import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { I18nService } from '@core/i18n/i18n.service';
import { DriveBackupService } from '@services/drive-backup';
import { ProfileBackupService } from '@services/profile-backup';
import { ProfileBackupPanelComponent } from './profile-backup-panel';

describe('ProfileBackupPanelComponent', () => {
  const file = {id:'first',createdTime:'2026-12-25T00:00:00Z'};
  const second = {id:'second',createdTime:'2026-12-24T00:00:00Z'};
  const connected = signal(true);
  const drive = {
    available:signal(true), connected,
    prepare:vi.fn(async () => {}),
    connect:vi.fn(async () => { connected.set(true); }),
    disconnect:vi.fn(() => connected.set(false)),
    list:vi.fn(async () => [file,second]),
    remove:vi.fn(async (_file: typeof file) => {}),
  };
  const backup = {download:vi.fn(),restore:vi.fn()};
  beforeEach(() => {
    vi.clearAllMocks();
    connected.set(true);
    TestBed.configureTestingModule({providers:[
      {provide: DriveBackupService,useValue:drive},
      {provide: ProfileBackupService,useValue:backup},
    ]});
    TestBed.inject(I18nService).setLang('es');
  });
  async function render() {
    const fixture = TestBed.createComponent(ProfileBackupPanelComponent);
    fixture.detectChanges(); await new Promise(resolve => setTimeout(resolve,0)); await fixture.whenStable(); fixture.detectChanges();
    return fixture;
  }
  it('requires confirmation and only removes the selected cloud copy', async () => {
    const fixture = await render();
    const panel = fixture.componentInstance;
    const root: HTMLElement = fixture.nativeElement;
    const deleteButton = [...root.querySelectorAll('button')].find(b => b.getAttribute('aria-label')?.startsWith('Eliminar '))!;
    deleteButton.click(); fixture.detectChanges();
    expect(drive.remove).not.toHaveBeenCalled();
    expect(root.textContent).toContain('permanentemente');
    panel.deleteTarget.set(null); fixture.detectChanges();
    expect(drive.remove).not.toHaveBeenCalled();
    deleteButton.click(); fixture.detectChanges();
    const confirm = [...root.querySelectorAll('button')].find(b => b.textContent?.includes('Eliminar definitivamente'))!;
    confirm.click(); await new Promise(resolve => setTimeout(resolve,0)); await fixture.whenStable(); fixture.detectChanges();
    expect(drive.remove).toHaveBeenCalledExactlyOnceWith(file);
    expect(panel.files()).toEqual([second]);
    expect(root.textContent).toContain('Respaldo eliminado');
    expect(backup.restore).not.toHaveBeenCalled();
    expect(backup.download).not.toHaveBeenCalled();
  });
  it('clears pending deletion when switching or disconnecting accounts', async () => {
    const fixture = await render();
    const panel = fixture.componentInstance;
    panel.askDelete(file);
    await panel.connect();
    expect(drive.connect).toHaveBeenCalledOnce();
    expect(panel.deleteTarget()).toBeNull();
    await panel.deleteDrive();
    panel.askDelete(second);
    panel.disconnect();
    expect(panel.files()).toEqual([]);
    expect(panel.deleteTarget()).toBeNull();
    expect(drive.remove).not.toHaveBeenCalled();
    expect(backup.restore).not.toHaveBeenCalled();
  });
});
