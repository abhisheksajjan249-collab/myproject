import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  validateUpload,
  sanitizeFilename,
  buildPathname,
  pickDocCategory,
  MAX_PHOTO_BYTES,
  MAX_DOCUMENT_BYTES,
} from '../../api/_documents.js'

test('validateUpload enforces the type allow-list per kind', () => {
  assert.equal(
    validateUpload({ kind: 'photo', contentType: 'image/png', size: 100 }).ok,
    true,
  )
  assert.equal(
    validateUpload({ kind: 'photo', contentType: 'application/pdf', size: 100 })
      .ok,
    false,
  ) // pdf not a photo
  assert.equal(
    validateUpload({
      kind: 'document',
      contentType: 'application/pdf',
      size: 100,
    }).ok,
    true,
  )
  assert.equal(
    validateUpload({ kind: 'document', contentType: 'text/html', size: 100 })
      .ok,
    false,
  )
  assert.equal(
    validateUpload({ kind: 'bogus', contentType: 'image/png', size: 1 }).ok,
    false,
  )
})

test('validateUpload enforces byte caps', () => {
  assert.equal(
    validateUpload({
      kind: 'photo',
      contentType: 'image/png',
      size: MAX_PHOTO_BYTES + 1,
    }).ok,
    false,
  )
  assert.equal(
    validateUpload({
      kind: 'document',
      contentType: 'application/pdf',
      size: MAX_DOCUMENT_BYTES + 1,
    }).ok,
    false,
  )
  assert.equal(
    validateUpload({
      kind: 'document',
      contentType: 'application/pdf',
      size: MAX_DOCUMENT_BYTES,
    }).ok,
    true,
  )
})

test('sanitizeFilename defeats path traversal and odd characters', () => {
  assert.equal(sanitizeFilename('../../etc/passwd'), 'passwd')
  assert.equal(sanitizeFilename('my offer!.pdf'), 'my_offer_.pdf')
  assert.equal(sanitizeFilename('a\\b\\c.docx'), 'c.docx')
  assert.equal(sanitizeFilename(''), 'file')
})

test('buildPathname namespaces by kind and person', () => {
  const p = buildPathname({
    kind: 'document',
    personId: 'E-1',
    filename: 'offer.pdf',
  })
  assert.match(p, /^documents\/E-1\/\d+-offer\.pdf$/)
  const ph = buildPathname({
    kind: 'photo',
    personId: 'E-2',
    filename: 'me.png',
  })
  assert.match(ph, /^photos\/E-2\/\d+-me\.png$/)
  // a malicious personId can't escape the folder
  const evil = buildPathname({
    kind: 'photo',
    personId: '../../x',
    filename: 'a.png',
  })
  assert.ok(!evil.includes('..'))
})

test('pickDocCategory falls back to other', () => {
  assert.equal(pickDocCategory('offer_letter'), 'offer_letter')
  assert.equal(pickDocCategory('nonsense'), 'other')
})
