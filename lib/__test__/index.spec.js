const convert = require('../index');

describe('index', () => {
  describe('should provide correct description of duplicated units', () => {
    it.each([
      { unit: '%', measure: undefined, expectedMeasure: 'gasConcentration' },
      { unit: '%', measure: 'gasConcentration', expectedMeasure: 'gasConcentration' },
      { unit: '%', measure: 'proportion', expectedMeasure: 'proportion' },
    ])('with unit: %s and measure: %s, expects measure: %s', ({ unit, measure, expectedMeasure }) => {
      const { measure: actualMeasure } = convert(undefined, measure).describe(unit);

      expect(actualMeasure).toContain(expectedMeasure);
    });
  });

  describe('should throw unsupported compatibility error', () => {
    it.each([
      { unit: '%', measure: 'angle' },
      { unit: 'm3', measure: 'energy' },
      { unit: 'km', measure: 'gravity' },
      { unit: 'g', measure: 'length' },
      { unit: 'watt', measure: 'force' },
    ])('with unit: %s and measure: %s, expects unsupported compatibility error', ({ unit, measure }) => {
      expect(() => convert(undefined, measure).describe(unit)).toThrowError(`Unsupported compatibility for unit ${unit} and measure ${measure}`);
    })
  })

  describe('should throw unsupported measure error', () => {
    it.each([
      { unit: '%', measure: 'anglee' },
      { unit: 'm3', measure: 'energyy' },
      { unit: 'km', measure: 'gravityy' },
      { unit: 'g', measure: 'lengthh' },
      { unit: 'watt', measure: 'forcee' },
    ])('with unit: %s and measure: %s, expects unsupported measure error', ({ unit, measure }) => {
      expect(() => convert(undefined, measure).describe(unit)).toThrowError(`Unsupported measure ${measure}, use one of: ${convert().measures()}`);
    })
  })

  describe('should throw incompatible measures error', () => {
    it.each([
      { sourceUnit: '%', targetUnit: 'm3' },
      { sourceUnit: 'm3', targetUnit: 'm' },
      { sourceUnit: 'km', targetUnit: '%' },
    ])('with source unit: %s and target unit: %s, expects incompatible measures error', ({ sourceUnit, targetUnit }) => {
      expect(() => convert().from(sourceUnit).to(targetUnit)).toThrowError(/Cannot convert incompatible measures of/);
    })
  })

  describe('should not throw incompatible measures error for unit pair from the same measure', () => {
    it.each([
      { sourceUnit: 'ppm', targetUnit: '%EMA' },
    ])('with source unit: %s and target unit: %s, expects valid convertation', ({ sourceUnit, targetUnit }) => {
      expect(() => convert().from(sourceUnit).to(targetUnit)).not.toThrowError(/Cannot convert incompatible measures of/);
    })
  });

  describe('should get unit name by alias', () => {
    it.each([
      { unit: 'mm', alias: 'mm' },
      { unit: 'lb/Mgal', alias: 'lbm/Mgal' },
      { unit: '32nd', alias: 'in/32' },
      { unit: 'in', alias: '"' },
      { unit: 'ft', alias: "'" },
      { unit: 'API', alias: 'gAPI' },
      { unit: 'API', alias: 'gapi' },
      { unit: 'API', alias: 'GAPI' },
      { unit: 'gal/min', alias: 'galUS/min' },
      { unit: 'gal/min', alias: 'galus/min' },
      { unit: 'gal/min', alias: 'GPM' },
      { unit: 'gal/min', alias: 'gpm' },
      { unit: 'psi', alias: 'PSIG' },
      { unit: 'psi', alias: 'psig' },
      { unit: 'psi', alias: 'PSIA' },
      { unit: 'psi', alias: 'psia' },
    ])('get unit: %s by alias: %s', ({ unit, alias }) => {
      expect(convert().getUnitKeyByAlias(alias)).toBe(unit);
    });
  });

  describe('should convert from WITSML unit spellings', () => {
    it.each([
      { from: 'PSIG', to: 'kPa', expected: 6.894757 },
      { from: 'PSIA', to: 'kPa', expected: 6.894757 },
      { from: 'GPM', to: 'l/min', expected: 3.785412 },
      { from: 'galUS/min', to: 'l/min', expected: 3.785412 },
      { from: 'gAPI', to: 'API', expected: 1 },
    ])('converts 1 $from to $expected $to', ({ from, to, expected }) => {
      expect(convert(1).from(from).to(to)).toBeCloseTo(expected, 3);
    });
  });

  describe('unit list test', () => {
    it('should get unit list without aliases', () => {
      const unitList = convert().list('mass');

      expect(unitList).not.toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            aliases: expect.any(Array)
          })
        ])
      );
    });

    it('should get unit list without aliases', () => {
      const unitList = convert().listWithAlias('mass');

      expect(unitList).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            aliases: expect.any(Array)
          })
        ])
      );
    });
  });

  describe('_resolveAbbrInMeasure', () => {
    const resolve = (abbr, measure) => convert(0)._resolveAbbrInMeasure(abbr, measure);

    it('returns abbr unchanged when measure does not exist', () => {
      expect(resolve('m', 'nonExistentMeasure')).toBe('m');
    });

    it('returns abbr when it is already a canonical unit key', () => {
      expect(resolve('psi', 'pressure')).toBe('psi');
      expect(resolve('ohmm', 'resistivity')).toBe('ohmm');
      expect(resolve('m', 'length')).toBe('m');
    });

    it('resolves alias to canonical key within resistivity', () => {
      expect(resolve('ohm.m', 'resistivity')).toBe('ohmm');
    });

    it('resolves PSI to psi within pressure', () => {
      expect(resolve('PSI', 'pressure')).toBe('psi');
    });

    it('resolves length aliases to m', () => {
      expect(resolve('meter', 'length')).toBe('m');
      expect(resolve('m.', 'length')).toBe('m');
    });

    it('resolves Hz to 1/s within angularVelocity', () => {
      expect(resolve('Hz', 'angularVelocity')).toBe('1/s');
    });

    it('returns abbr when no unit in measure matches key or alias', () => {
      expect(resolve('notARealUnit', 'pressure')).toBe('notARealUnit');
      expect(resolve('ohm.m', 'length')).toBe('ohm.m');
    });

    it('does not use units from another measure', () => {
      expect(resolve('kpsi', 'length')).toBe('kpsi');
    });
  });
});
