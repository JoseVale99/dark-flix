import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ProfileService, DfProfile } from '@services/profile';
import { profileAvatarUrl, PROFILE_ICON_KEYS, ProfileIconKey } from '@core/models/profile-icons';
import { ProfileBackupPanelComponent } from './backup/profile-backup-panel';
import { FormsModule } from '@angular/forms';
import { I18nService } from '@core/i18n/i18n.service';
import { BrandLogoComponent } from '@shared/components/brand-logo/brand-logo';
import { ThemeSwitcherComponent } from '@shared/components/theme-switcher/theme-switcher';
import { LanguageSwitcherComponent } from '@shared/components/language-switcher/language-switcher';

@Component({
  selector: 'df-profiles-view',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, LanguageSwitcherComponent, ThemeSwitcherComponent, BrandLogoComponent, ProfileBackupPanelComponent],
  template: `
    <main class="relative isolate flex min-h-dvh flex-col overflow-hidden bg-df-background text-df-ink">
      <div aria-hidden="true" class="absolute inset-0 -z-10 pointer-events-none bg-[radial-gradient(ellipse_at_50%_0%,color-mix(in_srgb,var(--color-df-accent)_6%,transparent),transparent_60%)]"></div>
      <header class="df-shell flex items-center justify-between gap-3 py-6 md:py-9">
        <div>
          <df-brand-logo variant="profiles" class="w-32 md:w-44" />
        </div>
        <div class="flex items-center gap-2">
          <df-language-switcher />
          <df-theme-switcher />
        </div>
      </header>

      <div class="flex flex-1 flex-col justify-center mx-auto w-full max-w-5xl px-5 py-10 sm:px-8 md:py-8">
        @if (!editMode()) {
          <section class="motion-safe:animate-df-enter">
            <div class="mx-auto mb-10 max-w-xl text-center">
              <p class="mb-3 text-sm font-semibold text-df-accent-text">{{ i18n.t('profiles.yours') }}</p>
              <h1 class="df-page-title">{{ i18n.t('profiles.who') }}</h1>
              <p class="mt-3 text-df-muted">{{ i18n.t('profiles.select') }}</p>
            </div>
            <div class="mx-auto flex max-w-4xl flex-wrap justify-center gap-4 sm:gap-5">
              @for (profile of profileService.profiles(); track profile.id) {
                @let active = profileService.activeProfile()?.id === profile.id;
                <button type="button" (click)="selectProfile(profile)"
                  class="group relative flex w-[calc(50%-0.5rem)] max-w-44 flex-col items-center gap-4 rounded-2xl border border-df-border bg-df-surface p-4 text-center shadow-sm transition-all aria-current:border-df-accent hover:-translate-y-1 hover:border-df-accent hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-df-accent sm:p-5 cursor-pointer"
                  [attr.aria-current]="active ? 'true' : null">
                  <div class="relative flex size-20 sm:size-24 items-center justify-center overflow-hidden rounded-2xl shadow-inner ring-1 ring-white/15"
                    [style.background]="'linear-gradient(145deg, ' + profile.color + ', #20151e 145%)'">
                    <div class="absolute inset-0 bg-[radial-gradient(circle_at_18%_18%,rgba(255,255,255,.25),transparent_60%)]"></div>
                    <img [src]="avatarUrl(profile.avatar)" alt="" class="relative size-[85%] object-contain drop-shadow-md" width="96" height="96">
                    @if (active) {
                      <span class="absolute bottom-1.5 right-1.5 flex size-6 items-center justify-center rounded-full bg-white text-black shadow" [attr.title]="i18n.t('profiles.active')">
                        <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>
                      </span>
                    }
                  </div>
                  <span class="w-full truncate font-semibold">{{ profile.name }}</span>
                </button>
              }
              @if (profileService.profiles().length < 4) {
                <button type="button" (click)="startAdd()" class="group flex w-[calc(50%-0.5rem)] max-w-44 flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-df-border bg-df-surface/45 p-4 text-df-muted hover:text-df-ink hover:border-df-accent hover:bg-df-surface focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-df-accent transition-all sm:p-5 cursor-pointer">
                  <span class="size-20 sm:size-24 flex items-center justify-center rounded-2xl bg-df-elevated group-hover:bg-df-accent/10">
                    <svg viewBox="0 0 24 24" class="size-8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
                  </span>
                  <span class="text-sm font-semibold">{{ i18n.t('profiles.add') }}</span>
                </button>
              }
            </div>
            <div class="mt-10 text-center">
              <button type="button" (click)="editMode.set('manage')" class="inline-flex items-center gap-2 rounded-full border border-df-border bg-df-surface px-5 py-3 font-semibold text-sm hover:bg-df-overlay focus-visible:outline-2 focus-visible:outline-df-accent cursor-pointer transition-colors">
                <svg viewBox="0 0 24 24" class="size-4 text-df-accent-text" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m13.5 6.5 4 4M4 20l4.8-1 11-11a2.8 2.8 0 0 0-4-4L5 15l-1 5Z"/></svg>
                {{ i18n.t('profiles.manage') }}
              </button>
            </div>
          </section>
        } @else if (editMode() === 'manage') {
          <section class="mx-auto w-full max-w-3xl motion-safe:animate-df-enter">
            <div class="flex flex-wrap items-end justify-between gap-4 mb-6">
              <div>
                <p class="text-sm font-semibold text-df-accent-text mb-2">{{ profileService.profiles().length }} / 4</p>
                <h1 class="df-page-title">{{ i18n.t('profiles.manage') }}</h1>
                <p class="mt-3 text-sm text-df-muted">{{ i18n.t('profiles.manageHint') }}</p>
              </div>
              @if (profileService.profiles().length < 4) {
                <button type="button" (click)="startAdd()" class="rounded-xl bg-df-accent px-4 py-3 text-sm font-semibold text-white hover:bg-df-accent-hover cursor-pointer">+ {{ i18n.t('profiles.add') }}</button>
              }
            </div>
            <div class="grid gap-3">
              @for (profile of profileService.profiles(); track profile.id) {
                <article class="rounded-2xl border border-df-border bg-df-surface p-4 sm:p-5 shadow-sm">
                  <div class="flex flex-wrap items-center gap-3">
                    <div class="size-14 shrink-0 rounded-xl flex items-center justify-center shadow-inner" [style.background]="'linear-gradient(140deg,' + profile.color + ',#20151e 145%)'">
                      <img [src]="avatarUrl(profile.avatar)" alt="" class="size-12 object-contain" width="96" height="96">
                    </div>
                    <div class="flex-1 min-w-20">
                      <p class="font-semibold truncate">{{ profile.name }}</p>
                      @if (profileService.activeProfile()?.id === profile.id) {
                        <p class="flex items-center gap-1.5 mt-1 text-xs text-df-muted"><span class="size-2 bg-df-accent rounded-full"></span>{{ i18n.t('profiles.active') }}</p>
                      }
                    </div>
                    <div class="flex shrink-0 gap-2">
                      <button type="button" (click)="startEdit(profile)" class="rounded-lg border border-df-border px-3 py-2 text-sm font-semibold hover:bg-df-overlay transition-colors cursor-pointer">{{ i18n.t('profiles.edit') }}</button>
                      @if (profileService.profiles().length > 1) {
                        <button type="button" (click)="pendingDelete.set(profile.id)" class="rounded-lg px-3 py-2 text-sm font-semibold text-df-accent-text hover:bg-df-accent/10 transition-colors cursor-pointer">{{ i18n.t('profiles.delete') }}</button>
                      }
                    </div>
                  </div>
                  @if (pendingDelete() === profile.id) {
                    <div class="mt-4 rounded-xl border border-df-accent/30 p-4 bg-df-accent/5">
                      <p class="text-sm">{{ i18n.t('profiles.deleteConfirm', {name: profile.name}) }}</p>
                      <div class="mt-3 flex gap-2 justify-end">
                        <button type="button" (click)="pendingDelete.set(null)" class="rounded-lg border border-df-border px-3 py-2 text-sm cursor-pointer">{{ i18n.t('profiles.cancel') }}</button>
                        <button type="button" (click)="confirmDelete(profile.id)" class="rounded-lg bg-df-accent text-white px-3 py-2 text-sm font-semibold cursor-pointer">{{ i18n.t('profiles.delete') }}</button>
                      </div>
                    </div>
                  }
                </article>
              }
            </div>
            <df-profile-backup-panel />
            <button type="button" (click)="cancelManage()" class="mt-6 inline-flex rounded-xl border border-df-border bg-df-surface px-5 py-3 font-semibold text-sm hover:bg-df-overlay cursor-pointer">{{ i18n.t('profiles.done') }}</button>
          </section>
        } @else {
          <section class="mx-auto w-full max-w-3xl motion-safe:animate-df-enter">
            <h1 class="df-page-title">{{ i18n.t(editMode() === 'add' ? 'profiles.new' : 'profiles.editTitle') }}</h1>
            <p class="mt-3 text-df-muted">{{ i18n.t('profiles.customize') }}</p>
            <form (ngSubmit)="saveProfile()" class="mt-7 grid overflow-hidden rounded-3xl border border-df-border bg-df-surface shadow-sm md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
              <div class="relative flex min-h-48 flex-col items-center justify-center gap-4 overflow-hidden border-b border-df-border bg-df-elevated p-6 text-center md:border-r md:border-b-0">
                <div class="absolute inset-0 opacity-20 pointer-events-none" [style.background]="'radial-gradient(circle at 50% 40%, ' + selectedColor() + ', transparent 65%)'"></div>
                <div class="relative size-28 sm:size-36 rounded-3xl flex items-center justify-center shadow-xl ring-1 ring-white/20" [style.background]="'linear-gradient(140deg,' + selectedColor() + ',#20151e 145%)'">
                  <img [src]="avatarUrl(selectedAvatar())" alt="" class="size-[86%] object-contain drop-shadow-md" width="96" height="96">
                </div>
                <p class="relative text-lg font-semibold break-all">{{ editName || i18n.t('profiles.namePlaceholder') }}</p>
              </div>
              <div class="flex flex-col gap-6 p-5 sm:p-7">
                <div>
                  <label for="profile-name" class="block mb-2 text-sm font-semibold">{{ i18n.t('profiles.name') }}</label>
                  <input id="profile-name" [(ngModel)]="editName" name="profileName" maxlength="18" [placeholder]="i18n.t('profiles.namePlaceholder')" required class="w-full rounded-xl border border-df-border bg-df-background text-df-ink placeholder-df-subtle px-4 py-3 outline-none focus:border-df-accent focus:ring-1 focus:ring-df-accent">
                </div>
                <fieldset>
                  <legend class="mb-3 text-sm font-semibold">{{ i18n.t('profiles.icon') }}</legend>
                  <div class="grid grid-cols-4 sm:grid-cols-6 gap-2">
                    @for (key of iconKeys; track key) {
                      <button type="button" (click)="selectedAvatar.set(key)" [attr.aria-label]="avatarLabel(key)" [title]="avatarLabel(key)" [attr.aria-pressed]="selectedAvatar() === key" class="aria-pressed:border-df-accent aria-pressed:bg-df-accent/10 aspect-square rounded-lg border border-df-border bg-df-elevated hover:bg-df-overlay focus-visible:outline-2 focus-visible:outline-df-accent flex items-center justify-center p-1.5 cursor-pointer transition-colors">
                        <img [src]="avatarUrl(key)" alt="" class="w-full h-full max-w-12 max-h-12 object-contain" width="96" height="96" loading="lazy" decoding="async">
                      </button>
                    }
                  </div>
                </fieldset>
                <fieldset>
                  <legend class="mb-3 text-sm font-semibold">{{ i18n.t('profiles.color') }}</legend>
                  <div class="flex flex-wrap gap-2.5">
                    @for (color of colors; track color) {
                      <button type="button" (click)="selectedColor.set(color)" [attr.aria-label]="i18n.t('profiles.colorLabel', {color:color})" [attr.aria-pressed]="selectedColor() === color" [style.background-color]="color" class="size-8 rounded-full border border-black/10 flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-df-accent cursor-pointer hover:scale-110 transition-transform">
                        @if (selectedColor() === color) { <svg viewBox="0 0 24 24" class="size-5 text-white" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg> }
                      </button>
                    }
                  </div>
                </fieldset>
                <div class="flex gap-3 mt-1">
                  <button type="button" (click)="cancelEdit()" class="flex-1 rounded-xl border border-df-border py-3 text-sm font-semibold hover:bg-df-overlay cursor-pointer">{{ i18n.t('profiles.cancel') }}</button>
                  <button type="submit" [disabled]="!editName.trim()" class="flex-1 rounded-xl bg-df-accent text-white py-3 text-sm font-semibold hover:bg-df-accent-hover disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer">{{ i18n.t(editMode() === 'add' ? 'profiles.create' : 'profiles.save') }}</button>
                </div>
              </div>
            </form>
          </section>
        }
      </div>
      <footer class="df-shell pb-6 text-center text-xs text-df-muted">
        <a href="/privacy.html" target="_blank" rel="noopener noreferrer" class="underline underline-offset-4 hover:text-df-ink">{{ i18n.t('backup.privacy') }}</a>
      </footer>
    </main>
  `
})
export class ProfilesViewComponent {
  public readonly i18n = inject(I18nService);
  public profileService = inject(ProfileService);
  private router = inject(Router);

  editMode   = signal<null | 'manage' | 'add' | 'edit'>(null);
  editingId  = signal<string | null>(null);
  pendingDelete = signal<string | null>(null);

  // Form state
  editName       = '';
  selectedAvatar = signal<ProfileIconKey>('cinema');
  selectedColor  = signal('#e50914');

  iconKeys = PROFILE_ICON_KEYS;
  colors   = ProfileService.COLORS;

  readonly avatarUrl = profileAvatarUrl;
  avatarLabel(key: ProfileIconKey): string {
    return this.i18n.t(`avatars.${key}`);
  }

  selectProfile(profile: DfProfile): void {
    this.profileService.selectProfile(profile);
    this.router.navigate(['/']);
  }

  goHome(): void {
    this.router.navigate(['/']);
  }

  startAdd(): void {
    this.pendingDelete.set(null);
    this.editingId.set(null);
    this.editName = '';
    this.selectedAvatar.set('cinema');
    this.selectedColor.set(ProfileService.COLORS[0]);
    this.editMode.set('add');
  }

  cancelManage(): void {
    this.pendingDelete.set(null);
    this.editMode.set(null);
  }

  confirmDelete(id: string): void {
    if (id !== this.pendingDelete()) return;
    this.profileService.deleteProfile(id);
    this.pendingDelete.set(null);
  }

  startEdit(profile: DfProfile): void {
    this.pendingDelete.set(null);
    this.editingId.set(profile.id);
    this.editName = profile.name;
    this.selectedAvatar.set(profile.avatar);
    this.selectedColor.set(profile.color);
    this.editMode.set('edit');
  }

  cancelEdit(): void {
    this.editName = '';
    this.editingId.set(null);
    this.editMode.set('manage');
  }

  saveProfile(): void {
    if (!this.editName.trim()) return;
    if (this.editMode() === 'add') {
      if (this.profileService.profiles().length >= 4) return;
      this.profileService.addProfile(this.editName, this.selectedAvatar(), this.selectedColor());
    } else if (this.editMode() === 'edit' && this.editingId()) {
      this.profileService.updateProfile(this.editingId()!, {
        name:   this.editName,
        avatar: this.selectedAvatar(),
        color:  this.selectedColor(),
      });
    }
    this.editMode.set('manage');
    this.editName = '';
    this.editingId.set(null);
  }
}
