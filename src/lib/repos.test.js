import {test} from 'node:test';
import assert from 'node:assert/strict';
import {repoProblem, shortRepoUrl} from './repos.js';

test('repoProblem gives plain words, never the URL', () => {
  const url = 'https://raw.githubusercontent.com/DokushoApp/extensions/main/index.json';
  assert.equal(repoProblem(`Failed to fetch ${url}: HTTP 404 Not Found`), 'Not found (404). Check the address.');
  assert.equal(repoProblem(`Failed to fetch ${url}: HTTP 503 Service Unavailable`), 'The server refused it (HTTP 503).');
  assert.equal(repoProblem(`Failed to fetch ${url}: error sending request`), "Couldn't reach the server. Check your connection.");
  assert.equal(repoProblem('Invalid index.json: expected value at line 1'), "That address isn't a source list Dokusho can read.");
  assert.equal(repoProblem('Invalid repo URL: relative URL without a base'), 'Not a web address. It should start with https://');
  assert.equal(repoProblem('something else'), "Didn't load.");
});

test('shortRepoUrl', () => {
  assert.equal(shortRepoUrl('https://raw.githubusercontent.com/Aidoku-Community/sources/gh-pages/index.min.json'), 'github.com/Aidoku-Community/sources');
  assert.equal(shortRepoUrl('http://127.0.0.1:8765/index.json'), '127.0.0.1:8765');
  assert.equal(shortRepoUrl('https://example.com/repo/index.json'), 'example.com/repo');
  assert.equal(shortRepoUrl('not a url'), 'not a url');
});
