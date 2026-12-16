import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { VR_ASSET_CATALOG, VR_ENVIRONMENTS } from '../features/vr/vr-types.ts';
import { generateProceduralVrWorld, VR_WORLD_TEMPLATES } from '../features/vr/vr-templates.ts';
import { MODEL_BLUEPRINTS, MODEL_PART_CATALOG } from '../features/vr/custom-model-types.ts';
import { getSqliteDb } from '../lib/sqliteDb.ts';

describe('VR Creator Studio & 3D Model Maker', () => {
  it('provides 10 immersive environments and 36 procedural 3D assets including campus architecture', () => {
    assert.equal(Object.keys(VR_ENVIRONMENTS).length, 10);
    assert.equal(VR_ASSET_CATALOG.length, 36);
    assert.ok('aus-campus' in VR_ENVIRONMENTS);
    assert.ok('aus-sunset' in VR_ENVIRONMENTS);
    const campusAssets = VR_ASSET_CATALOG.filter((a) => a.category === 'Campus Architecture');
    assert.equal(campusAssets.length, 12);
    for (const env of Object.values(VR_ENVIRONMENTS)) {
      assert.ok(env.name.length > 0);
      assert.ok(env.audioBaseHz > 30);
    }
  });

  it('defines valid starter VR world templates including the Australian Campus capstone', () => {
    assert.ok(VR_WORLD_TEMPLATES.length >= 5);
    assert.equal(VR_WORLD_TEMPLATES[0].id, 'tpl-aus-campus');
    assert.equal(VR_WORLD_TEMPLATES[0].environment, 'aus-campus');
    for (const tpl of VR_WORLD_TEMPLATES) {
      assert.ok(tpl.objects.length >= 4);
      assert.ok(tpl.environment in VR_ENVIRONMENTS);
      assert.equal(typeof tpl.lighting.bloomStrength, 'number');
    }
    const quizObjects = VR_WORLD_TEMPLATES.flatMap((t) => t.objects).filter(
      (o) => o.interaction === 'quiz' && o.quiz
    );
    assert.ok(quizObjects.length >= 3);
  });

  it('procedurally generates balanced themed VR worlds for any seed', () => {
    const worldA = generateProceduralVrWorld(1001);
    const worldB = generateProceduralVrWorld(2042);
    assert.ok(worldA.objects.length >= 10);
    assert.ok(worldB.objects.length >= 10);
    assert.ok(worldA.environment in VR_ENVIRONMENTS);
    assert.ok(worldA.objects.some((o) => o.interaction === 'teleport'));
    assert.ok(worldA.objects.some((o) => o.interaction === 'quiz' && Boolean(o.quiz)));
  });

  it('provides 12 sculpting primitives and valid starter blueprints for 3D Model Maker', () => {
    assert.equal(MODEL_PART_CATALOG.length, 12);
    assert.ok(MODEL_BLUEPRINTS.length >= 3);
    for (const bp of MODEL_BLUEPRINTS) {
      assert.ok(bp.parts.length >= 4);
      for (const part of bp.parts) {
        assert.equal(part.position.length, 3);
        assert.equal(part.scale.length, 3);
      }
    }
  });

  it('initializes vr_worlds and custom_3d_models tables in SQLite and supports grading', () => {
    const db = getSqliteDb();
    const user = db
      .prepare('SELECT id FROM app_users LIMIT 1')
      .get() as { id: string } | undefined;
    assert.ok(user?.id, 'Expected at least one seeded app_user');

    const now = new Date().toISOString();
    const testWorldId = `vr-unit-test-${Date.now()}`;
    const testModelId = `m3d-unit-test-${Date.now()}`;

    try {
      const world = generateProceduralVrWorld(777);
      db.prepare(
        `INSERT INTO vr_worlds (
          id, user_id, author_name, name, description, environment, data_json,
          is_published, submitted_for_grade, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        testWorldId,
        user.id,
        'Student VR',
        world.name,
        world.description,
        world.environment,
        JSON.stringify(world),
        1,
        1,
        now,
        now
      );

      db.prepare(
        `UPDATE vr_worlds SET grade_score = ?, instructor_remarks = ?, graded_by = ? WHERE id = ?`
      ).run(98, 'Outstanding 3D STEAM world!', user.id, testWorldId);

      const fetched = db
        .prepare('SELECT id, grade_score, instructor_remarks, is_published FROM vr_worlds WHERE id = ?')
        .get(testWorldId) as {
        id: string;
        grade_score: number;
        instructor_remarks: string;
        is_published: number;
      };

      assert.equal(fetched.id, testWorldId);
      assert.equal(fetched.grade_score, 98);
      assert.equal(fetched.instructor_remarks, 'Outstanding 3D STEAM world!');
      assert.equal(fetched.is_published, 1);

      db.prepare(
        `INSERT INTO custom_3d_models (
          id, user_id, author_name, name, category, parts_json, is_published, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        testModelId,
        user.id,
        'Student VR',
        MODEL_BLUEPRINTS[0].name,
        'Robotics',
        JSON.stringify(MODEL_BLUEPRINTS[0].parts),
        1,
        now,
        now
      );

      const modelRow = db
        .prepare('SELECT id, name FROM custom_3d_models WHERE id = ?')
        .get(testModelId) as { id: string; name: string };
      assert.equal(modelRow.name, MODEL_BLUEPRINTS[0].name);
    } finally {
      db.prepare('DELETE FROM vr_worlds WHERE id = ?').run(testWorldId);
      db.prepare('DELETE FROM custom_3d_models WHERE id = ?').run(testModelId);
    }
  });
});
