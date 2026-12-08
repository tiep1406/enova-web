import * as migration_20261125_013443_initial from './20261125_013443_initial';
import * as migration_20261125_025847_traffic_fields from './20261125_025847_traffic_fields';
import * as migration_20261126_023124_enova_catalog from './20261126_023124_enova_catalog';
import * as migration_20261126_030227_contact_defaults from './20261126_030227_contact_defaults';
import * as migration_20261127_013208_menu_va_danh_muc from './20261127_013208_menu_va_danh_muc';
import * as migration_20261127_030258_trang_chu_va_giao_dien from './20261127_030258_trang_chu_va_giao_dien';
import * as migration_20261127_034229_ban_nhap_trang from './20261127_034229_ban_nhap_trang';
import * as migration_20261127_083237_bang_gia_cong_cu from './20261127_083237_bang_gia_cong_cu';

export const migrations = [
  {
    up: migration_20261125_013443_initial.up,
    down: migration_20261125_013443_initial.down,
    name: '20261125_013443_initial',
  },
  {
    up: migration_20261125_025847_traffic_fields.up,
    down: migration_20261125_025847_traffic_fields.down,
    name: '20261125_025847_traffic_fields',
  },
  {
    up: migration_20261126_023124_enova_catalog.up,
    down: migration_20261126_023124_enova_catalog.down,
    name: '20261126_023124_enova_catalog',
  },
  {
    up: migration_20261126_030227_contact_defaults.up,
    down: migration_20261126_030227_contact_defaults.down,
    name: '20261126_030227_contact_defaults',
  },
  {
    up: migration_20261127_013208_menu_va_danh_muc.up,
    down: migration_20261127_013208_menu_va_danh_muc.down,
    name: '20261127_013208_menu_va_danh_muc',
  },
  {
    up: migration_20261127_030258_trang_chu_va_giao_dien.up,
    down: migration_20261127_030258_trang_chu_va_giao_dien.down,
    name: '20261127_030258_trang_chu_va_giao_dien',
  },
  {
    up: migration_20261127_034229_ban_nhap_trang.up,
    down: migration_20261127_034229_ban_nhap_trang.down,
    name: '20261127_034229_ban_nhap_trang',
  },
  {
    up: migration_20261127_083237_bang_gia_cong_cu.up,
    down: migration_20261127_083237_bang_gia_cong_cu.down,
    name: '20261127_083237_bang_gia_cong_cu'
  },
];
