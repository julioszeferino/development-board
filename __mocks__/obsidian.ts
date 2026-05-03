// Mock for Obsidian API — used in Jest tests only
export class Plugin {
  app: any;
  manifest: any;
  loadData = jest.fn().mockResolvedValue({});
  saveData = jest.fn().mockResolvedValue(undefined);
  addCommand = jest.fn();
  addSettingTab = jest.fn();
  registerEvent = jest.fn();
  registerView = jest.fn();
  addRibbonIcon = jest.fn();
}

export class PluginSettingTab {
  app: any;
  plugin: any;
  containerEl: any = { empty: jest.fn(), createEl: jest.fn() };
  constructor(app: any, plugin: any) {
    this.app = app;
    this.plugin = plugin;
  }
  display(): void {}
}

export class ItemView {
  app: any;
  leaf: any;
  containerEl: any = {
    children: [null, { empty: jest.fn(), createEl: jest.fn() }],
  };
  getViewType(): string { return ''; }
  getDisplayText(): string { return ''; }
  async onOpen(): Promise<void> {}
  async onClose(): Promise<void> {}
}

export class Modal {
  app: any;
  contentEl: any = { empty: jest.fn(), createEl: jest.fn() };
  constructor(app: any) { this.app = app; }
  open(): void {}
  close(): void {}
  onOpen(): void {}
  onClose(): void {}
}

export class Setting {
  constructor(containerEl: any) {}
  setName = jest.fn().mockReturnThis();
  setDesc = jest.fn().mockReturnThis();
  addText = jest.fn().mockReturnThis();
  addDropdown = jest.fn().mockReturnThis();
  addToggle = jest.fn().mockReturnThis();
}

export class Notice {
  constructor(message: string) {}
}

export const normalizePath = (path: string) => path.replace(/\\/g, '/');

export const Platform = {
  isMobile: false,
  isDesktop: true,
  isMobileApp: false,
  isDesktopApp: true,
};
