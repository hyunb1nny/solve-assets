import test from 'node:test'
import assert from 'node:assert/strict'
import {normalize,defaults,profileKey,choices} from './profile.js'
test('invalid input falls back to catalog defaults',()=>{for (const bad of [null,{}, {wand:'constructor',eyes:'not-a-color',clasp:[],view:'x'}])assert.deepEqual(normalize(bad),defaults)})
test('all combinations survive persistence',()=>{for(const wand in choices.wand)for(const clasp in choices.clasp)for(const glasses in choices.glasses){const p={...defaults,wand,clasp,glasses,view:'bust'};assert.deepEqual(normalize(JSON.parse(JSON.stringify(p))),p)}})
test('user profiles do not collide',()=>assert.notEqual(profileKey('u:1'),profileKey('u%3A1')))
