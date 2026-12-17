import test from 'node:test';
import assert from 'node:assert/strict';
import { CUSTOM_JSON_ID, FEED_URL, parseProject, readProjects, makePayload, filterProjects, safeUrl } from '../src/directory.js';

const row = {
  id: '470203901350510592',
  block_num: 109477877,
  custom_id: CUSTOM_JSON_ID,
  required_posting_auths: ['test-owner'],
  json: JSON.stringify({
    name: 'Demo &amp; tools', description: 'On-chain app', author: 'spoof',
    tags: ['demo', 'Tool'], category: 'tool', status: 'beta',
    screenshots: ['https://files.peakd.com/photo.png', 'javascript:alert(1)']
  })
};

test('existing feed, operation id, authority, and escaped text remain compatible', () => {
  assert.equal(FEED_URL, 'https://rpc.mahdiyari.info/hafsql/operations/custom_json/hivebuilds_silva?limit=100');
  const project = parseProject(row);
  assert.equal(project.id, row.id);
  assert.equal(project.name, 'Demo & tools');
  assert.equal(project.author, 'test-owner');
  assert.deepEqual(project.screenshots, ['https://files.peakd.com/photo.png']);
  assert.equal(parseProject({op: ['custom_json',row]}).author, 'test-owner');
});

test('malformed rows cannot hide valid projects; ids are deduplicated', () => {
  const rows = [null, {json: '{'}, {json: {}}, {...row, custom_id:'another-app'}, row, row];
  for (const response of [rows, {data:rows}, {result:rows}]) assert.equal(readProjects(response).length, 1);
  assert.throws(() => readProjects({error:'unavailable'}));
  assert.equal(parseProject({json: {name:'A',description:'B',status:'constructor',category:'__proto__'}}).category, 'other');
});

test('only public web protocols and exact approved image hosts pass through', () => {
  for (const url of ['javascript:alert(1)', 'data:image/svg+xml,...', 'https://a:b@hive.io/', '']) {
    assert.equal(safeUrl(url), '');
  }
  for (const url of ['https://images.hive.blog.evil.test/', 'https://notimages.hive.blog/', 'http://i.ecency.com/', 'https://i.ecency.com:444/']) {
    assert.equal(safeUrl(url, true), '');
  }
  assert.equal(safeUrl('https://i.ecency.com/p/test', true), 'https://i.ecency.com/p/test');
});

test('search, sorting, categories and saved projects combine without mutating source', () => {
  const p = parseProject(row);
  const all = [p, {...p, id:'b', block:1, name:'Another', category:'dex'}];
  const options = {category:'all', query:'', sort:'name'};
  assert.equal(filterProjects(all, options)[0].id, 'b');
  assert.equal(filterProjects(all, {...options, sort:'newest'})[0].id, p.id);
  assert.equal(filterProjects(all, {...options, sort:'oldest'})[0].id, 'b');
  for (const query of ['DEMO', '@test-owner', 'On-chain']) {
    assert.deepEqual(filterProjects(all, {...options, query, saved:new Set([p.id]), category:'tool'}), [p]);
  }
  assert.equal(all[0].id, p.id);
});

test('Keychain payload preserves expected field names, status and app identifier', () => {
  const fields = {
    name:'My project', description:'Useful app', full_description:'Details', logo:'', launch_post:'',
    category:'tool', status:'live', url:'https://hive.io/', github:'', tags:'tag, Other',
    screenshots:'https://i.ecency.com/p/test'
  };
  assert.deepEqual(makePayload(fields), {
    ...fields, tags:['tag','other'], screenshots:[fields.screenshots], app:'hivebuilds/1.0'
  });
  assert.throws(() => makePayload({...fields, name:' '}));
  assert.throws(() => makePayload({...fields, logo:'https://unlisted.example/p.png'}));
  assert.throws(() => makePayload({...fields, screenshots:Array(5).fill(fields.screenshots).join(',')}));
});
