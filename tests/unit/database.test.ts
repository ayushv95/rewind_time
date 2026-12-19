import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { fixtureAnalysis } from "../fixtures/analysis";

test("SQL migration enforces ownership, immutable client data, atomic saves, leases, and cascading deletion", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth; create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as 'select nullif(current_setting(''request.jwt.claim.sub'',true),'''')::uuid';
      grant usage on schema auth,public to anon,authenticated,service_role; grant execute on function auth.uid() to anon,authenticated,service_role;
      insert into auth.users values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');`);
    await db.exec(
      await readFile("supabase/migrations/202612190001_phase3.sql", "utf8"),
    );
    const snapshot = await fixtureAnalysis();
    const owner = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      other = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
    await db.exec("set role service_role");
    await db.query("select public.save_analysis($1,$2::jsonb,$3)", [
      owner,
      JSON.stringify(snapshot),
      "same-input",
    ]);
    await db.query("select public.save_analysis($1,$2::jsonb,$3)", [
      owner,
      JSON.stringify(snapshot),
      "same-input",
    ]);
    assert.equal(
      (
        await db.query<{ count: number }>(
          "select count(*)::int as count from public.analyses",
        )
      ).rows[0].count,
      1,
    );
    await assert.rejects(
      db.query("select public.save_analysis($1,$2::jsonb,$3)", [
        other,
        JSON.stringify(snapshot),
        "same-input",
      ]),
    );
    await db.exec(
      `set role authenticated; set request.jwt.claim.sub='${other}'`,
    );
    assert.equal(
      (await db.query("select * from public.source_records")).rows.length,
      0,
    );
    assert.equal(
      (await db.query("select * from public.analyses")).rows.length,
      0,
    );
    await db.exec(`set request.jwt.claim.sub='${owner}'`);
    assert.equal(
      (await db.query("select * from public.analyses")).rows.length,
      1,
    );
    assert.equal(
      (await db.query("select * from public.source_records")).rows.length,
      6,
    );
    await assert.rejects(
      db.query("update public.analyses set status='complete'"),
    );
    await assert.rejects(
      db.query("select public.save_analysis($1,$2::jsonb,$3)", [
        owner,
        JSON.stringify(snapshot),
        "same-input",
      ]),
    );
    await db.exec("set role anon");
    await assert.rejects(db.query("select * from public.analyses"));
    await db.exec("set role service_role");
    const job = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
    assert.equal(
      (
        await db.query<{ claim_analysis: boolean }>(
          "select public.claim_analysis($1,$2,$3)",
          [other, snapshot.id, job],
        )
      ).rows[0].claim_analysis,
      false,
    );
    assert.equal(
      (
        await db.query<{ claim_analysis: boolean }>(
          "select public.claim_analysis($1,$2,$3)",
          [owner, snapshot.id, job],
        )
      ).rows[0].claim_analysis,
      true,
    );
    assert.equal(
      (
        await db.query<{ claim_analysis: boolean }>(
          "select public.claim_analysis($1,$2,$3)",
          [owner, snapshot.id, job],
        )
      ).rows[0].claim_analysis,
      false,
    );
    await db.query(
      "select public.finish_analysis($1,$2,$3,null,'Provider unavailable','test-model')",
      [owner, snapshot.id, job],
    );
    assert.equal(
      (await db.query<{ status: string }>("select status from public.analyses"))
        .rows[0].status,
      "unavailable",
    );
    assert.equal(
      (await db.query("select * from public.source_records")).rows.length,
      6,
    );
    await db.query("delete from public.analyses where id=$1 and user_id=$2", [
      snapshot.id,
      owner,
    ]);
    for (const table of [
      "uploaded_files",
      "source_records",
      "aggregates",
      "insights",
    ])
      assert.equal(
        (await db.query(`select * from public.${table}`)).rows.length,
        0,
      );
    assert.equal(
      (
        await db.query<{ analysis_id: string | null }>(
          "select analysis_id from public.analysis_requests",
        )
      ).rows[0].analysis_id,
      null,
    );
  } finally {
    await db.close();
  }
});
