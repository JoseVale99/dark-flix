import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { I18nService } from '@core/i18n/i18n.service';
import { ProfileBackup } from '@core/models/profile-backup';
import { ProfileBackupService } from '@services/profile-backup';
import { DriveBackupFile, DriveBackupService } from '@services/drive-backup';

@Component({
  selector:'df-profile-backup-panel',
  changeDetection:ChangeDetectionStrategy.OnPush,
  template:`
    <section class="mt-8 rounded-2xl border border-df-border bg-df-surface p-5 sm:p-6 shadow-sm">
      <h2 class="text-lg font-semibold">{{ i18n.t('backup.title') }}</h2>
      <p class="mt-2 text-sm text-df-muted">{{ i18n.t('backup.description') }}</p>
      <div class="mt-5 flex flex-wrap gap-3">
        <button type="button" (click)="download()" [disabled]="busy()" class="rounded-xl border border-df-border px-4 py-3 text-sm font-semibold hover:bg-df-overlay disabled:opacity-50 cursor-pointer">{{ i18n.t('backup.export') }}</button>
        <label class="inline-flex items-center rounded-xl border border-df-border px-4 py-3 text-sm font-semibold hover:bg-df-overlay cursor-pointer focus-within:outline-2 focus-within:outline-df-accent">
          {{ i18n.t('backup.import') }}
          <input type="file" accept=".json,application/json" class="sr-only" [disabled]="busy()" (change)="readFile($event)">
        </label>
      </div>
      <div class="mt-6 border-t border-df-border pt-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 class="font-semibold">Google Drive</h3>
            <p class="mt-1 text-sm text-df-muted">{{ i18n.t('backup.driveHint') }}</p>
          </div>
          @if (drive.available()) {
            @if (drive.connected()) {
              <div class="flex flex-wrap gap-2">
              <button type="button" (click)="connect()" [disabled]="busy()" class="rounded-lg border border-df-border px-3 py-2 text-sm hover:bg-df-overlay disabled:opacity-50 cursor-pointer">{{ i18n.t('backup.switchAccount') }}</button>
              <button type="button" (click)="disconnect()" [disabled]="busy()" class="rounded-lg border border-df-border px-3 py-2 text-sm hover:bg-df-overlay disabled:opacity-50 cursor-pointer">{{ i18n.t('backup.disconnect') }}</button>
              </div>
            } @else {
              <button type="button" (click)="connect()" [disabled]="busy()" class="rounded-xl bg-df-accent px-4 py-3 text-sm font-semibold text-white hover:bg-df-accent-hover disabled:opacity-50 cursor-pointer">{{ i18n.t('backup.connect') }}</button>
            }
          } @else {
            <span class="rounded-full bg-df-elevated px-3 py-1.5 text-xs text-df-muted">{{ i18n.t('backup.unavailable') }}</span>
          }
        </div>
        <p class="mt-3 text-xs text-df-muted">{{ i18n.t('backup.disconnectHint') }} <a href="https://myaccount.google.com/connections" target="_blank" rel="noopener noreferrer" class="underline underline-offset-4 hover:text-df-ink">{{ i18n.t('backup.manageAccess') }}</a></p>
        @if (drive.connected()) {
          <div class="mt-4 flex gap-3 flex-wrap">
            <button type="button" (click)="saveDrive()" [disabled]="busy()" class="rounded-xl bg-df-accent px-4 py-3 text-sm font-semibold text-white hover:bg-df-accent-hover disabled:opacity-50 cursor-pointer">{{ i18n.t('backup.saveDrive') }}</button>
            <button type="button" (click)="refresh()" [disabled]="busy()" class="rounded-xl border border-df-border px-4 py-3 text-sm hover:bg-df-overlay disabled:opacity-50 cursor-pointer">{{ i18n.t('backup.refresh') }}</button>
          </div>
          @if (!files().length) { <p class="mt-4 text-sm text-df-muted">{{ i18n.t('backup.empty') }}</p> }
          <ul class="mt-4 grid max-h-96 gap-2 overflow-y-auto overscroll-contain">
            @for (file of files(); track file.id) {
              <li class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-df-border p-3">
                <span class="text-sm">{{ dateLabel(file.createdTime) }}</span>
                <div class="flex flex-wrap items-center gap-4">
                <button type="button" (click)="readDrive(file)" [disabled]="busy()" class="text-sm font-semibold text-df-accent-text hover:underline disabled:opacity-50 cursor-pointer">{{ i18n.t('backup.preview') }}</button>
                <button type="button" (click)="askDelete(file)" [disabled]="busy()" class="text-sm font-semibold text-df-muted hover:text-df-accent-text hover:underline disabled:opacity-50 cursor-pointer" [attr.aria-label]="i18n.t('backup.delete') + ' ' + dateLabel(file.createdTime)">{{ i18n.t('backup.delete') }}</button>
                </div>
              </li>
            }
          </ul>
          @if (deleteTarget(); as file) {
            <div class="mt-4 rounded-xl border border-df-accent/40 bg-df-accent/5 p-4" role="region" [attr.aria-label]="i18n.t('backup.deleteTitle')">
              <p class="font-semibold">{{ i18n.t('backup.deleteTitle') }}</p>
              <p class="mt-1 text-sm">{{ dateLabel(file.createdTime) }}</p>
              <p class="mt-2 text-sm text-df-muted">{{ i18n.t('backup.deleteWarning') }}</p>
              <div class="mt-4 flex flex-wrap gap-2">
                <button type="button" (click)="deleteTarget.set(null)" [disabled]="busy()" class="rounded-lg border border-df-border px-3 py-2 text-sm cursor-pointer disabled:opacity-50">{{ i18n.t('profiles.cancel') }}</button>
                <button type="button" (click)="deleteDrive()" [disabled]="busy()" class="rounded-lg bg-df-accent px-3 py-2 text-sm font-semibold text-white cursor-pointer disabled:opacity-50">{{ i18n.t('backup.deleteConfirm') }}</button>
              </div>
            </div>
          }
        }
      </div>
      @if (pending(); as snapshot) {
        <div class="mt-6 rounded-xl border border-df-accent/40 bg-df-accent/5 p-4" role="region" [attr.aria-label]="i18n.t('backup.preview')">
          <p class="font-semibold">{{ i18n.t('backup.replace') }}</p>
          <p class="mt-2 text-sm text-df-muted">{{ dateLabel(snapshot.createdAt) }} · {{ i18n.t('backup.profileCount', {count:snapshot.profiles.length}) }}</p>
          <p class="mt-1 text-sm">{{ profileNames(snapshot) }}</p>
          <p class="mt-3 text-sm">{{ i18n.t('backup.warning') }}</p>
          <div class="mt-4 flex flex-wrap gap-2">
            <button type="button" (click)="download()" class="rounded-lg border border-df-border px-3 py-2 text-sm font-semibold cursor-pointer">{{ i18n.t('backup.export') }}</button>
            <button type="button" (click)="pending.set(null)" class="rounded-lg border border-df-border px-3 py-2 text-sm cursor-pointer">{{ i18n.t('profiles.cancel') }}</button>
            <button type="button" (click)="restore()" class="rounded-lg bg-df-accent px-3 py-2 text-sm font-semibold text-white cursor-pointer">{{ i18n.t('backup.confirm') }}</button>
          </div>
        </div>
      }
      @if (busy()) { <p class="mt-3 text-sm text-df-muted" role="status">{{ i18n.t('backup.working') }}</p> }
      @if (status() === 'error') { <p class="mt-3 text-sm text-df-accent-text" role="alert">{{ i18n.t('backup.error') }}</p> }
      @if (status() === 'deleted') { <p class="mt-3 text-sm font-semibold" role="status">{{ i18n.t('backup.deleted') }}</p> }
      @if (status() === 'saved') { <p class="mt-3 text-sm font-semibold" role="status">{{ i18n.t('backup.saved') }}</p> }
          <a class="mt-4 inline-block text-xs text-df-muted underline underline-offset-4 hover:text-df-ink" href="/privacy.html" target="_blank" rel="noopener noreferrer">{{ i18n.t('backup.privacy') }}</a>
    </section>
  `
})
export class ProfileBackupPanelComponent {
  readonly i18n = inject(I18nService);
  private readonly backup = inject(ProfileBackupService);
  readonly drive = inject(DriveBackupService);
  readonly files = signal<DriveBackupFile[]>([]);
  readonly pending = signal<ProfileBackup|null>(null);
  readonly deleteTarget = signal<DriveBackupFile|null>(null);
  readonly busy = signal(false);
  readonly status = signal<'error'|'saved'|'deleted'|null>(null);

  constructor() { void this.drive.prepare().then(() => { if (this.drive.connected()) void this.refresh(); }); }
  dateLabel(date: string): string { return new Intl.DateTimeFormat(this.i18n.locale(),{dateStyle:'medium',timeStyle:'short'}).format(new Date(date)); }
  profileNames(snapshot: ProfileBackup): string { return snapshot.profiles.map(p => p.profile.name).join(', '); }
  download(): void { try { this.backup.download(); this.status.set(null); } catch { this.status.set('error'); } }
  async readFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0]; input.value = '';
    if (!file) return;
    this.pending.set(null); this.deleteTarget.set(null);
    await this.run(async () => this.pending.set(await this.backup.readFile(file)));
  }
  async connect(): Promise<void> {
    await this.run(async () => {
      this.clearDriveSelection();
      await this.drive.connect(); this.files.set(await this.drive.list());
    });
  }
  private clearDriveSelection(): void { this.files.set([]); this.pending.set(null); this.deleteTarget.set(null); }
  disconnect(): void { if (this.busy()) return; this.drive.disconnect(); this.clearDriveSelection(); this.status.set(null); }
  async refresh(): Promise<void> { await this.run(async () => { this.deleteTarget.set(null); this.files.set(await this.drive.list()); }); }
  async saveDrive(): Promise<void> {
    await this.run(async () => { this.deleteTarget.set(null); await this.drive.save(this.backup.serialize()); this.status.set('saved'); this.files.set(await this.drive.list()); });
  }
  async readDrive(file: DriveBackupFile): Promise<void> {
    this.pending.set(null); this.deleteTarget.set(null);
    await this.run(async () => this.pending.set(await this.drive.read(file)));
  }
  askDelete(file: DriveBackupFile): void {
    if (this.busy() || !this.drive.connected() || !this.files().some(item => item.id === file.id)) return;
    this.pending.set(null);
    this.status.set(null);
    this.deleteTarget.set(file);
  }
  async deleteDrive(): Promise<void> {
    const file = this.deleteTarget();
    if (!file || !this.drive.connected() || this.busy()) return;
    await this.run(async () => {
      await this.drive.remove(file);
      this.files.update(files => files.filter(item => item.id !== file.id));
      this.deleteTarget.set(null);
      this.status.set('deleted');
    });
  }
  restore(): void {
    const snapshot = this.pending();
    if (!snapshot || this.busy()) return;
    try { this.backup.restore(snapshot); } catch { this.status.set('error'); }
  }
  private async run(task:()=>Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true); this.status.set(null);
    try { await task(); } catch { this.status.set('error'); }
    finally {
      if (!this.drive.connected()) { this.files.set([]); this.deleteTarget.set(null); }
      this.busy.set(false);
    }
  }
}
