import { TestBed } from '@angular/core/testing';

import { AUDIO_PACKS, MUSIC_CONFIG } from './audio.config';
import { AudioCueConfig, MusicCue } from './audio.models';
import { AudioService } from './audio.service';

describe('AudioService pack selection', () => {
  let audio: AudioService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [AudioService] });
    audio = TestBed.inject(AudioService);
  });

  afterEach(() => {
    audio.stopAllAudio();
    localStorage.removeItem('gearithm.audio.settings.v1');
  });

  it('previews any pack and restores the progress selection afterwards', () => {
    audio.setSelectedAudioPack('dark-classic');
    audio.previewAudioPack('tribal-deluxe');
    audio.setSelectedAudioPack('arcane-crystal');

    expect(audio.activeAudioPack()).toBe('tribal-deluxe');

    audio.endAudioPackPreview('arcane-crystal');
    expect(audio.activeAudioPack()).toBe('arcane-crystal');
  });

  it('uses distinct menu, gameplay and outcome assets for the available packs', () => {
    const menuSources = new Set<string>();
    const gameplaySources = new Set<string>();
    const outcomeSources = {
      'game.win': new Set<string>(),
      'game.perfect': new Set<string>(),
      'game.fail': new Set<string>(),
    };

    for (const pack of AUDIO_PACKS) {
      audio.setSelectedAudioPack(pack.id);
      const menu = audio.resolveActivePackSource(MUSIC_CONFIG['menu.main'].sources[0]);
      const gameplay = audio.resolveActivePackSource(MUSIC_CONFIG['game.adventure'].sources[0]);
      expect(menu).toContain(`${pack.assetRoot}/music/menu/`);
      expect(gameplay).toContain(`${pack.assetRoot}/music/gameplay/`);
      expect(menu).not.toBe(gameplay);
      menuSources.add(menu);
      gameplaySources.add(gameplay);

      for (const cue of ['game.win', 'game.perfect', 'game.fail'] as const) {
        const source = audio.resolveActivePackSource(audio.sfxConfig(cue).sources[0]);
        expect(source).toBe(`${pack.assetRoot}/music/gameplay/${cue.slice(5)}.mp3`);
        outcomeSources[cue].add(source);
      }
    }

    expect(menuSources.size).toBe(AUDIO_PACKS.length);
    expect(gameplaySources.size).toBe(AUDIO_PACKS.length);
    expect(outcomeSources['game.win'].size).toBe(AUDIO_PACKS.length);
    expect(outcomeSources['game.perfect'].size).toBe(AUDIO_PACKS.length);
    expect(outcomeSources['game.fail'].size).toBe(AUDIO_PACKS.length);
    expect(audio.sfxConfig('ui.tap').sources[0]).toBe('assets/audio/sfx/ui/tap.wav');
  });

  it('requests the correct music source on pack changes and menu to gameplay transitions', () => {
    const requestedSources: string[] = [];
    const musicFactory = audio as unknown as {
      createMusicAudio(config: AudioCueConfig, cue: MusicCue): HTMLAudioElement;
    };
    spyOn(musicFactory, 'createMusicAudio').and.callFake((config: AudioCueConfig, cue: MusicCue) => {
      requestedSources.push(`${cue}: ${audio.resolveActivePackSource(config.sources[0])}`);
      const element = document.createElement('audio');
      spyOn(element, 'load').and.stub();
      spyOn(element, 'play').and.returnValue(Promise.resolve());
      return element;
    });

    audio.playMusic('menu.main');
    audio.previewAudioPack('arcane-crystal');
    expect(audio.currentMusicCue()).toBe('menu.main');
    audio.playMusic('game.adventure');
    audio.endAudioPackPreview('tribal-deluxe');
    audio.playMusic('menu.main');

    expect(requestedSources).toEqual([
      'menu.main: assets/audio/packs/dark-classic/music/menu/gearithm_menu.mp3',
      'menu.main: assets/audio/packs/arcane-crystal/music/menu/gearithm_menu.mp3',
      'game.adventure: assets/audio/packs/arcane-crystal/music/gameplay/gearithm.mp3',
      'game.adventure: assets/audio/packs/tribal-deluxe/music/gameplay/gearithm.mp3',
      'menu.main: assets/audio/packs/tribal-deluxe/music/menu/gearithm_menu.mp3',
    ]);
  });
});
