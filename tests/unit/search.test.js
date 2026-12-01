import { test } from "node:test";
import assert from "node:assert/strict";
import {
  validateFilters,
  heuristicParse,
  buildPeopleQuery,
  parseFilterJSON,
  SAFE_COLUMNS,
} from "../../api/_search.js";

test("validateFilters keeps only allowed fields and values", () => {
  const f = validateFilters({
    role: "employee",
    status: "active",
    department: "engineering", // case-insensitive match
    position: "  Software Engineer  ",
    joinedMonth: "2026-11",
    // these must be dropped:
    dropTable: "users",
    password: "x",
    status2: "nope",
    role_bad: "admin",
  });
  assert.deepEqual(f, {
    role: "employee",
    status: "active",
    department: "Engineering",
    position: "Software Engineer",
    joinedMonth: "2026-11",
  });
});

test("validateFilters rejects invalid enum values", () => {
  assert.deepEqual(
    validateFilters({ role: "superuser", status: "vacationing" }),
    {},
  );
  assert.deepEqual(validateFilters({ department: "Legal" }), {});
  assert.deepEqual(validateFilters({ joinedMonth: "Nov 2026" }), {});
  assert.deepEqual(validateFilters(null), {});
  assert.deepEqual(validateFilters("select *"), {});
});

test("heuristicParse: department", () => {
  assert.deepEqual(heuristicParse("Show all employees in Engineering"), {
    role: "employee",
    department: "Engineering",
  });
  assert.deepEqual(
    heuristicParse("Show employees in the AI Research department"),
    {
      role: "employee",
      department: "AI Research",
    },
  );
});

test("heuristicParse: role and status", () => {
  assert.deepEqual(heuristicParse("Show all interns"), { role: "intern" });
  assert.deepEqual(heuristicParse("Show employees with active status"), {
    role: "employee",
    status: "active",
  });
});

test("heuristicParse: designation", () => {
  const f = heuristicParse(
    "Find employees whose designation is Software Engineer",
  );
  assert.equal(f.position, "software engineer");
  assert.equal(f.role, "employee");
});

test("heuristicParse: joining month", () => {
  const f = heuristicParse("Find employees who joined in November 2026");
  assert.equal(f.joinedMonth, "2026-11");
});

test("heuristicParse: location", () => {
  const f = heuristicParse("Find employees working in Bengaluru");
  assert.equal(f.location, "bengaluru");
  assert.equal(f.role, "employee");
});

test("buildPeopleQuery produces a parameterized query", () => {
  const { text, params } = buildPeopleQuery({
    role: "employee",
    department: "Engineering",
    location: "Bengaluru",
  });
  assert.match(
    text,
    /where role = \$1 and department = \$2 and location ILIKE \$3/,
  );
  assert.deepEqual(params, ["employee", "Engineering", "%Bengaluru%"]);
  assert.match(text, /limit 200/);
});

test("buildPeopleQuery never selects sensitive columns", () => {
  const { text } = buildPeopleQuery({});
  assert.doesNotMatch(text, /password/i);
  assert.doesNotMatch(text, /password_hash/i);
  assert.ok(!SAFE_COLUMNS.includes("password_hash"));
  assert.ok(!SAFE_COLUMNS.includes("username"));
  // empty filters → no WHERE clause
  assert.doesNotMatch(text, /where/i);
});

test("buildPeopleQuery escapes values via parameters, not string interpolation", () => {
  const { text, params } = buildPeopleQuery({
    name: "'; drop table people;--",
  });
  // the dangerous string is a bound parameter, never inlined into SQL
  assert.match(text, /ILIKE \$1/);
  assert.equal(params[0], "%'; drop table people;--%");
  assert.doesNotMatch(text, /drop table/i);
});

test("parseFilterJSON tolerates code fences and prose", () => {
  assert.deepEqual(parseFilterJSON('```json\n{"role":"intern"}\n```'), {
    role: "intern",
  });
  assert.deepEqual(
    parseFilterJSON('Here you go: {"department":"Design"} hope that helps'),
    {
      department: "Design",
    },
  );
  assert.deepEqual(parseFilterJSON("not json at all"), {});
  assert.deepEqual(parseFilterJSON(""), {});
});
