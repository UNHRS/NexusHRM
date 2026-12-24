import { prisma } from '../src/utils/prisma.js';
import { app } from '../src/app.js';

// The suite reseeds the database, so refuse to run against anything else.
if (!new URL(process.env.DATABASE_URL).pathname.endsWith('_test')) {
  throw new Error('Tests erase the database. Point DATABASE_URL at one whose name ends in "_test".');
}

let server;
let baseUrl;

export async function startApi() {
  await import('../prisma/seed.js');
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
}

export async function stopApi() {
  await new Promise((resolve) => server.close(resolve));
  await prisma.$disconnect();
}

/** Sends JSON, or FormData unchanged, and returns { status, body }. */
export async function call(token, method, path, data) {
  const isForm = data instanceof FormData;
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(token && { authorization: `Bearer ${token}` }),
      ...(data && !isForm && { 'content-type': 'application/json' })
    },
    body: isForm ? data : data && JSON.stringify(data)
  });
  const text = await response.text();
  let body = text;
  try {
    body = JSON.parse(text);
  } catch {
    // Downloads are not JSON.
  }
  return { status: response.status, body };
}

export async function login(username, password = 'password123') {
  const { body } = await call(null, 'POST', '/auth/login', { username, password });
  return body.token;
}
