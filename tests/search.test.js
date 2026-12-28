import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { searchCompanies } from '../src/search.js'

const companies = JSON.parse(readFileSync(new URL('../src/companies.json', import.meta.url)))
const top = (q, f) => searchCompanies(companies, q, f).results[0]?.company.name

test('dataset has 600 companies', () => assert.equal(companies.length, 600))
test('exact current name', () => assert.match(top('Quillon Agro India Private Limited'), /Quillon Agro/))
test('former name finds current company', () => {
  const r = searchCompanies(companies, 'Everline Foods').results[0]
  assert.match(r.company.name, /Quillon Agro/)
  assert.match(r.matchedOn, /Former name/)
})
test('misspelling still finds company', () => assert.match(top('Quilon Agro'), /Quillon Agro/))
test('swapped letters', () => assert.ok(searchCompanies(companies, 'Chnadika Textiles').results.length))
test('company number exact', () => assert.equal(top('U91543WB1991PTC100411'), 'Quillon Agro India Private Limited'))
test('near-twins both appear, distinguishable', () => {
  const names = searchCompanies(companies, 'Chandika Textiles').results.map((r) => r.company.name)
  assert.ok(names.includes('Chandika Textiles Private Limited'))
  assert.ok(names.includes('Chandika Textiles India Private Limited'))
})
test('state filter narrows', () => {
  const r = searchCompanies(companies, 'Chandika Textiles', { state: 'Maharashtra' })
  assert.ok(r.results.every((x) => x.company.state === 'Maharashtra'))
  assert.ok(r.results.some((x) => x.company.name === 'Chandika Textiles India Private Limited'))
})
test('status filter narrows', () => {
  const r = searchCompanies(companies, 'Chandika', { status: 'Active' })
  assert.ok(r.results.every((x) => x.company.status === 'Active'))
})
test('empty and very long input do not crash', () => {
  assert.equal(searchCompanies(companies, '').state, 'empty')
  assert.ok(searchCompanies(companies, 'x'.repeat(5000)).state)
})
test('no match state', () => assert.equal(searchCompanies(companies, 'zzqqxxyy').state, 'none'))
