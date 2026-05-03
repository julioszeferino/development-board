// src/obsidian-board-design/settings/SettingsTab.tsx

import { App, PluginSettingTab, Setting } from 'obsidian';
import type DevBoardPlugin from '../main';

export class DevBoardSettingsTab extends PluginSettingTab {
  private readonly plugin: DevBoardPlugin;

  constructor(app: App, plugin: DevBoardPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl('h2', { text: 'Development Board Settings' });

    new Setting(containerEl)
      .setName('Sandbox folder')
      .setDesc('Folder where task files are stored (relative to vault root).')
      .addText((text) =>
        text
          .setPlaceholder('tasks')
          .setValue(this.plugin.settings.sandboxFolder)
          .onChange(async (value) => {
            this.plugin.settings.sandboxFolder = value.trim() || 'tasks';
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName('Archive folder')
      .setDesc('Folder where completed tasks are archived.')
      .addText((text) =>
        text
          .setPlaceholder('tasks/archive')
          .setValue(this.plugin.settings.archiveFolder)
          .onChange(async (value) => {
            this.plugin.settings.archiveFolder = value.trim() || 'tasks/archive';
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName('Default context')
      .setDesc('Default context for new tasks.')
      .addDropdown((dropdown) =>
        dropdown
          .addOption('Work', 'Work')
          .addOption('Life', 'Life')
          .setValue(this.plugin.settings.defaultContext)
          .onChange(async (value) => {
            this.plugin.settings.defaultContext = value as 'Work' | 'Life';
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName('Default task type')
      .addDropdown((dropdown) =>
        dropdown
          .addOption('Task', 'Task')
          .addOption('Bug', 'Bug')
          .addOption('Feature', 'Feature')
          .addOption('Improvement', 'Improvement')
          .setValue(this.plugin.settings.defaultType)
          .onChange(async (value) => {
            this.plugin.settings.defaultType = value as 'Task' | 'Bug' | 'Feature' | 'Improvement';
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName('Default priority')
      .addDropdown((dropdown) =>
        dropdown
          .addOption('Low', 'Low')
          .addOption('Medium', 'Medium')
          .addOption('High', 'High')
          .addOption('Critical', 'Critical')
          .setValue(this.plugin.settings.defaultPriority)
          .onChange(async (value) => {
            this.plugin.settings.defaultPriority = value as 'Low' | 'Medium' | 'High' | 'Critical';
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName('Show story points')
      .setDesc('Display story point estimates on task cards.')
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.showStoryPoints).onChange(async (value) => {
          this.plugin.settings.showStoryPoints = value;
          await this.plugin.saveSettings();
        }),
      );

    new Setting(containerEl)
      .setName('Show energy level')
      .setDesc('Display energy level badges on task cards.')
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.showEnergyLevel).onChange(async (value) => {
          this.plugin.settings.showEnergyLevel = value;
          await this.plugin.saveSettings();
        }),
      );
  }
}
