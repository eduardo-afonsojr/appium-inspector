import {beforeEach, describe, expect, it, vi} from 'vitest';

import {
  getCapsObject,
  SAVE_RAW_DESIRED_CAPS,
  saveRawDesiredCaps,
} from '../../../app/common/renderer/actions/SessionBuilder.js';

vi.mock('../../../app/common/renderer/utils/logger.js', () => ({
  log: {
    debug: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));
vi.mock('i18next', () => ({
  default: {
    isInitialized: true,
    use: vi.fn().mockReturnThis(),
    init: vi.fn(),
  },
}));
vi.mock('../../../app/common/renderer/polyfills.js', () => ({
  setSetting: vi.fn(() => Promise.resolve()),
  getSetting: vi.fn(() => Promise.resolve(null)),
  openLink: vi.fn(),
  setTheme: vi.fn(),
  updateLanguage: vi.fn(),
  localesPath: '',
  loadSessionFileIfOpened: vi.fn().mockResolvedValue(null),
}));

describe('SessionBuilder actions', function () {
  describe('#saveRawDesiredCaps', function () {
    let mockDispatch;

    beforeEach(() => {
      mockDispatch = vi.fn();
    });

    const saveRawCaps = (currentCaps, rawCaps) => {
      saveRawDesiredCaps(currentCaps, JSON.stringify(rawCaps))(mockDispatch);
      expect(mockDispatch).toHaveBeenCalledTimes(1);
      const [action] = mockDispatch.mock.calls[0];
      expect(action.type).toBe(SAVE_RAW_DESIRED_CAPS);
      return action.caps;
    };

    it('should keep the type and value of text, number and boolean capabilities', function () {
      const caps = saveRawCaps([], {platformName: 'Android', 'appium:newCommandTimeout': 60, 'appium:noReset': true});

      expect(caps.map(({type, name, value}) => ({type, name, value}))).toEqual([
        {type: 'text', name: 'platformName', value: 'Android'},
        {type: 'number', name: 'appium:newCommandTimeout', value: 60},
        {type: 'boolean', name: 'appium:noReset', value: true},
      ]);
    });

    // The capability builder shows and edits an object value as JSON text
    it.each([
      ['an object', {args: ['--no-sandbox']}, '{"args":["--no-sandbox"]}'],
      ['an array', ['a', 'b'], '["a","b"]'],
      ['null', null, 'null'],
    ])('should store %s value as JSON text', function (_desc, rawValue, expectedValue) {
      const caps = saveRawCaps([], {'appium:options': rawValue});

      expect(caps).toHaveLength(1);
      expect(caps[0]).toMatchObject({type: 'object', name: 'appium:options', value: expectedValue});
      expect(getCapsObject(caps)).toEqual({'appium:options': rawValue});
    });

    it('should keep the id and enabled state of an existing capability', function () {
      const currentCaps = [{id: 'cap-1', enabled: false, type: 'text', name: 'appium:options', value: 'old'}];

      const caps = saveRawCaps(currentCaps, {'appium:options': {a: 1}});

      expect(caps).toEqual([{id: 'cap-1', enabled: false, type: 'object', name: 'appium:options', value: '{"a":1}'}]);
    });
  });
});
