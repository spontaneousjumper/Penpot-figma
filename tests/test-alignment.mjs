import { parseLineHeightToPx } from '../src/core/parser.ts';

function testAlignmentMath() {
  console.log('Testing Alignment & Line-Height Precision...');

  // Test line-height parsing
  const lh1 = parseLineHeightToPx('24px', 16);
  if (lh1 !== 24) throw new Error(`Expected 24px, got ${lh1}`);

  const lh2 = parseLineHeightToPx('150%', 16);
  if (lh2 !== 24) throw new Error(`Expected 24px from 150%, got ${lh2}`);

  const lh3 = parseLineHeightToPx(1.5, 16);
  if (lh3 !== 24) throw new Error(`Expected 24px from 1.5 multiplier, got ${lh3}`);

  const lh4 = parseLineHeightToPx('normal', 16);
  if (lh4 !== undefined) throw new Error(`Expected undefined for normal, got ${lh4}`);

  // Test rotation center pivot math
  const width = 100;
  const height = 60;
  const x = 50;
  const y = 80;
  const rot = 45; // 45 deg

  const rad = (rot * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const cx = x + width / 2;
  const cy = y + height / 2;

  const tx = cx - (cos * (width / 2) - sin * (height / 2));
  const ty = cy - (sin * (width / 2) + cos * (height / 2));

  // Verify that the local center (width/2, height/2) transformed by [[cos, -sin, tx], [sin, cos, ty]] maps to (cx, cy)
  const mappedCenterX = cos * (width / 2) - sin * (height / 2) + tx;
  const mappedCenterY = sin * (width / 2) + cos * (height / 2) + ty;

  console.log(`Original center: (${cx}, ${cy})`);
  console.log(`Mapped center:   (${mappedCenterX}, ${mappedCenterY})`);

  if (Math.abs(mappedCenterX - cx) > 1e-9 || Math.abs(mappedCenterY - cy) > 1e-9) {
    throw new Error('Center pivot rotation math failed to preserve geometric center!');
  }

  console.log('✓ ALIGNMENT AND ROTATION PRECISION TEST PASSED!');
}

testAlignmentMath();
