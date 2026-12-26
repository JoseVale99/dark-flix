import { DOCUMENT, Injectable, inject } from '@angular/core';
import { ProfileService } from '@services/profile';
import { BACKUP_MAX_BYTES, captureBackup, parseBackup, ProfileBackup, restoreBackup } from '@core/models/profile-backup';

@Injectable({ providedIn: 'root' })
export class ProfileBackupService {
  private readonly profiles = inject(ProfileService);
  private readonly document = inject(DOCUMENT);

  capture(): ProfileBackup {
    return captureBackup(localStorage, this.profiles.profiles());
  }

  serialize(): string {
    const text = JSON.stringify(this.capture());
    if (new Blob([text]).size > BACKUP_MAX_BYTES) throw Error('Backup too large');
    return text;
  }

  download(): void {
    const url = URL.createObjectURL(new Blob([this.serialize()], {type:'application/json'}));
    const anchor = this.document.createElement('a');
    anchor.href = url;
    anchor.download = 'darkflix-backup-' + new Date().toISOString().slice(0,10) + '.json';
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async readFile(file: File): Promise<ProfileBackup> {
    if (file.size > BACKUP_MAX_BYTES) throw Error('Backup too large');
    return parseBackup(await file.text());
  }

  restore(backup: ProfileBackup): void {
    // The profile screen is the entry point; no player is mounted. Reload
    // synchronously after writing to reset all cached signals and select a profile.
    restoreBackup(localStorage, backup, this.profiles.profiles());
    this.document.defaultView?.location.reload();
  }
}
