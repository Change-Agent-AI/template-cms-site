import * as migration_20261201_211015_init from './20261201_211015_init';

export const migrations = [
  {
    up: migration_20261201_211015_init.up,
    down: migration_20261201_211015_init.down,
    name: '20261201_211015_init'
  },
];
