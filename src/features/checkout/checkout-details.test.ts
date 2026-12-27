import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';

import {
  CHECKOUT,
  previewReference,
  stepIndex,
  validateDetails,
} from './checkout-details';

const VALID = {
  email: ' priya@example.com ',
  phone: '+91 98200 12345',
  name: 'Priya Shah',
  address: 'Flat 4, Sea View, Nepean Sea Road',
  landmark: '',
  city: 'Mumbai',
  state: 'Maharashtra',
  pincode: '400006',
};

describe('delivery details', () => {
  it('should accept a complete Indian address and tidy the mobile number', () => {
    const result = validateDetails(VALID);

    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.details.phone, '9820012345');
      assert.equal(result.details.email, 'priya@example.com');
    }
  });

  for (const [field, value] of [
    ['email', 'priya@'],
    ['phone', '12345'],
    ['phone', '5820012345'],
    ['pincode', '40006'],
    ['pincode', '012345'],
    ['state', 'Atlantis'],
    ['name', '   '],
  ] as const) {
    it(`should explain what to fix when ${field} is "${value}"`, () => {
      const result = validateDetails({ ...VALID, [field]: value });

      assert.equal(result.ok, false);
      if (!result.ok) assert.ok(result.errors[field]);
    });
  }

  it('should report one message per field, not one per rule', () => {
    const result = validateDetails({});

    assert.equal(result.ok, false);
    if (!result.ok) {
      for (const message of Object.values(result.errors))
        assert.doesNotMatch(message ?? '', /expected|undefined|invalid input/i);
      assert.ok(Object.keys(result.errors).length >= 7);
    }
  });
});

describe('preview reference', () => {
  it('should say it is a preview and avoid look-alike characters', () => {
    const reference = previewReference(() => 0.999);

    assert.ok(reference.startsWith(`${CHECKOUT.referencePrefix}-`));
    assert.equal(
      reference.length,
      CHECKOUT.referencePrefix.length + 1 + CHECKOUT.referenceLength,
    );
    assert.doesNotMatch(reference.slice(-CHECKOUT.referenceLength), /[01IO]/);
  });
});

describe('checkout steps', () => {
  it('should run bag, then details, then confirmation', () => {
    assert.deepEqual(
      [stepIndex('bag'), stepIndex('details'), stepIndex('confirmation')],
      [0, 1, 2],
    );
  });
});
