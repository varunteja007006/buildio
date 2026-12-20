import assert from "node:assert/strict";
import { test } from "node:test";

import { readPagination } from "./pagination";

test("list endpoints retain their default page sizes", () => {
  const params = new URLSearchParams();
  assert.deepEqual(readPagination(params), {
    page: 1,
    pageSize: 20,
    offset: 0,
  });
  assert.deepEqual(readPagination(params, 10), {
    page: 1,
    pageSize: 10,
    offset: 0,
  });
});

test("the offset uses the capped integer page size", () => {
  assert.deepEqual(readPagination(new URLSearchParams("page=3&pageSize=200")), {
    page: 3,
    pageSize: 100,
    offset: 200,
  });
  assert.deepEqual(
    readPagination(new URLSearchParams("page=2.9&pageSize=7.5")),
    {
      page: 2,
      pageSize: 7,
      offset: 7,
    },
  );
});

test("invalid inputs never produce a zero limit or an unsafe offset", () => {
  for (const value of ["", "0", "-1", "0.5", "abc", "Infinity"]) {
    const params = new URLSearchParams({ page: value, pageSize: value });
    assert.deepEqual(readPagination(params), {
      page: 1,
      pageSize: 20,
      offset: 0,
    });
  }
  assert.equal(readPagination(new URLSearchParams("page=1e99")).offset, 0);
});
