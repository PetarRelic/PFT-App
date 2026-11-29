import { ApiError } from '../api/ApiError';
import { createI18n } from '../i18n/i18n';
import { fieldMessages, stopReasonOf } from './fieldErrors';

describe('fieldErrors', () => {
  it('ONB-2, PRF-01b: every wrong field gets its allowed range, in the chosen language', async () => {
    const i18n = await createI18n('sr-Latn');
    const error = new ApiError(422, 'RULE_VIOLATION', [
      { rule: 'OUT_OF_RANGE', field: 'heightCm', min: 100, max: 250 },
      { rule: 'OUT_OF_RANGE', field: 'weightKg', min: 35, max: 300 },
    ]);

    expect(fieldMessages(error, i18n.t, 'sr-Latn')).toEqual({
      heightCm: 'Dozvoljeno: od 100 do 250',
      weightKg: 'Dozvoljeno: od 35 do 300',
    });
  });

  it('PRF-02b, PRF-02c: goal messages say the lowest goal or that it must be below the weight', async () => {
    const i18n = await createI18n('en');

    expect(fieldMessages(new ApiError(422, 'RULE_VIOLATION', [{ rule: 'GOAL_TOO_LOW', field: 'goalWeightKg', min: 59.9 }]), i18n.t, 'en'))
      .toEqual({ goalWeightKg: 'The lowest healthy goal for your height is 59.9 kg' });
    expect(fieldMessages(new ApiError(422, 'RULE_VIOLATION', [{ rule: 'OUT_OF_RANGE', field: 'goalWeightKg' }]), i18n.t, 'en'))
      .toEqual({ goalWeightKg: 'The goal must be below your current weight' });
  });

  it('PRF-01c, PRF-01d, PRF-06a: stop rules are recognised', () => {
    expect(stopReasonOf(new ApiError(422, 'RULE_VIOLATION', [{ rule: 'UNDERAGE' }]))).toBe('UNDERAGE');
    expect(stopReasonOf(new ApiError(422, 'RULE_VIOLATION', [{ rule: 'OUT_OF_RANGE', field: 'heightCm' }]))).toBeUndefined();
  });
});
