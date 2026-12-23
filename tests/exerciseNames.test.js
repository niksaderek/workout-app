// ABOUTME: Tests for exercise-name matching and merging helpers in app.jsx.
// ABOUTME: Slices the plain-JS helper block out of app.jsx, so no build step is needed.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const src = fs.readFileSync(path.join(__dirname, '..', 'app.jsx'), 'utf8');
const block = src.slice(src.indexOf('// SECTION_ID: exercise-names'), src.indexOf('// END_SECTION: exercise-names'));
const { exerciseNameKey, canonicalizeNames, renameExercise } =
  new Function(block + '\nreturn { exerciseNameKey, canonicalizeNames, renameExercise };')();

const w = (id, ...names) => ({ id, exercises: names.map(name => ({ name, sets: [] })) });

test('key ignores case and extra whitespace', () => {
  assert.strictEqual(exerciseNameKey('  Back   Extension '), exerciseNameKey('back extension'));
  assert.notStrictEqual(exerciseNameKey('Leg Curl'), exerciseNameKey('Leg Curls'));
});

test('canonicalize uses the most used spelling and leaves input untouched', () => {
  const input = [w(1, 'Back Extension'), w(2, 'Back extension'), w(3, 'Back Extension ')  , w(4, 'Back Extension')];
  const out = canonicalizeNames(input);
  assert.deepStrictEqual(out.map(x => x.exercises[0].name), Array(4).fill('Back Extension'));
  assert.strictEqual(input[1].exercises[0].name, 'Back extension');
});

test('canonicalize breaks a tie with the latest spelling', () => {
  const out = canonicalizeNames([w(1, 'dips'), w(2, 'Dips')]);
  assert.strictEqual(out[0].exercises[0].name, 'Dips');
});

test('rename returns only changed records, with new name and muscle group', () => {
  const input = [w(1, 'Leg Curls', 'Dips'), w(2, 'Dips'), w(3, 'leg curls ')];
  const changed = renameExercise(input, 'Leg Curls', 'Leg Curl', 'legs');
  assert.deepStrictEqual(changed.map(x => x.id), [1, 3]);
  assert.deepStrictEqual(changed[0].exercises.map(e => e.name), ['Leg Curl', 'Dips']);
  assert.strictEqual(changed[0].exercises[0].muscleGroup, 'legs');
  assert.strictEqual(input[0].exercises[0].name, 'Leg Curls');
});

test('a variant spelling takes the muscle group of the canonical spelling', () => {
  const e = (name, muscleGroup) => ({ id: 0, exercises: [{ name, muscleGroup, sets: [] }] });
  const out = canonicalizeNames([e('Back Extension', 'back'), e('Back Extension', 'back'), e('Back extension', 'core')]);
  assert.strictEqual(out[2].exercises[0].muscleGroup, 'back');
});
