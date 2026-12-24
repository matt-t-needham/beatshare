import { useState, useEffect, useRef } from 'react';
import type { SongStore } from '../store';
import type { GridResolution, MusicalKey, ScaleType, Song } from '../types';
import { ALL_KEYS, ALL_SCALES } from '../scales';
import { importFromFile } from '../persistence';
import { Tooltip } from './Tooltip';
import { Dropdown } from './Dropdown';

const RESOLUTIONS: { value: GridResolution; label: string }[] = [
  { value: 8, label: '8th' },
  { value: 16, label: '16th' },
  { value: 32, label: '32nd' },
  { value: 64, label: '64th' },
];

interface HeaderProps {
  store: SongStore;
  playing: boolean;
  onPlay: () => void;
  onStop: () => void;
  onShare: () => void;
  onSaveFile: () => void;
  onOpenFile: (song: Song) => void;
  onExportMidi: () => void;
  onDoubleUp: () => void;
  onClearAll: () => void;
  resolution: GridResolution;
  onResolutionChange: (r: GridResolution) => void;
  onKeyChange: (key: MusicalKey, scale: ScaleType) => void;
  zoom: number;
  onZoomChange: (z: number) => void;
}

const ZOOM_LEVELS = [0.5, 0.75, 1, 1.25, 1.5];

export function Header({ store, playing, onPlay, onStop, onShare, onSaveFile, onOpenFile, onExportMidi, onDoubleUp, onClearAll, resolution, onResolutionChange, onKeyChange, zoom, onZoomChange }: HeaderProps) {
  const { song, updateSong } = store;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(song.name);
  const [confirmClear, setConfirmClear] = useState(false);

  // Local state for numeric inputs so typing isn't clamped mid-keystroke
  const [bpmInput, setBpmInput] = useState(String(song.bpm));
  const [measuresInput, setMeasuresInput] = useState(String(song.measures));

  // Sync local state when song changes externally (e.g. URL load)
  useEffect(() => { setBpmInput(String(song.bpm)); }, [song.bpm]);
  useEffect(() => { setMeasuresInput(String(song.measures)); }, [song.measures]);

  const commitBpm = () => {
    const n = Number(bpmInput);
    if (n >= 40 && n <= 300) {
      updateSong({ bpm: n });
    } else {
      setBpmInput(String(song.bpm));
    }
  };

  const commitMeasures = (val?: string) => {
    const n = Number(val ?? measuresInput);
    if (n >= 1 && n <= 8 && Number.isInteger(n)) {
      updateSong({ measures: n });
    } else if (n > 8) {
      updateSong({ measures: 8 });
      setMeasuresInput('8');
    } else {
      setMeasuresInput(String(song.measures));
    }
  };

  const commitName = () => {
    updateSong({ name: nameInput.trim() || 'Untitled' });
    setEditingName(false);
  };

  return (
    <header className="bs-head">
      <div className="bix-head">
        <nav className="bix-site" aria-label="Breadcrumb">
          <a href="https://bix.computer/">bix.computer</a><span className="sep">/</span>
          <span aria-current="page">beatshare</span>
        </nav>
        <div className="bix-actions bs-file">
          <Tooltip text="Copy a shareable link to clipboard">
            <button className="bix-button ghost" onClick={onShare}>Share</button>
          </Tooltip>
          <Tooltip text="Save song as a .beatshare file">
            <button className="bix-button ghost" onClick={onSaveFile}>Save</button>
          </Tooltip>
          <Tooltip text="Open a .beatshare file">
            <button className="bix-button ghost" onClick={() => fileInputRef.current?.click()}>Open</button>
          </Tooltip>
          <Tooltip text="Download song as a MIDI file">
            <button className="bix-button ghost" onClick={onExportMidi}>Export MIDI</button>
          </Tooltip>
        </div>
      </div>
      <div className="bs-toolbar">
        {/* Song name */}
        {editingName ? (
          <input
            className="bix-input bs-name"
            aria-label="Song name"
            value={nameInput}
            onChange={e => setNameInput(e.target.value)}
            onBlur={commitName}
            onKeyDown={e => { if (e.key === 'Enter') commitName(); if (e.key === 'Escape') setEditingName(false); }}
            autoFocus
          />
        ) : (
          <Tooltip text="Click to rename">
            <h1 className="bix-title bs-title">
              <button onClick={() => { setNameInput(song.name); setEditingName(true); }}>
                {song.name}<i className="bix-dot">.</i>
              </button>
            </h1>
          </Tooltip>
        )}

        <Tooltip text={playing ? 'Stop playback' : 'Start playback (Space)'}>
          <button
            onClick={playing ? onStop : onPlay}
            className="bix-button bs-play"
          >
            {playing ? 'Stop' : 'Play'}
          </button>
        </Tooltip>

        <div className="bs-group">
          <label className="bix-label">BPM</label>
          <input
            type="number"
            min={40}
            max={300}
            value={bpmInput}
            onChange={e => setBpmInput(e.target.value)}
            onBlur={commitBpm}
            onKeyDown={e => { if (e.key === 'Enter') commitBpm(); }}
            aria-label="BPM"
            className="bix-input bs-num"
          />
        </div>

        <div className="bs-group">
          <label className="bix-label">Bars</label>
          <input
            type="number"
            min={1}
            max={8}
            value={measuresInput}
            onChange={e => {
              setMeasuresInput(e.target.value);
              const n = Number(e.target.value);
              if (Number.isInteger(n) && n >= 1) {
                commitMeasures(e.target.value);
              }
            }}
            onBlur={() => commitMeasures()}
            onKeyDown={e => { if (e.key === 'Enter') commitMeasures(); }}
            aria-label="Bars"
            className="bix-input bs-num"
          />
          {(() => {
            const canDoubleUp = song.tracks.some(t => t.steps.length > 0);
            return (
              <Tooltip text={canDoubleUp ? 'Double the bars and copy all content into the new bars' : 'Add a track with some notes first'}>
                <button
                  onClick={onDoubleUp}
                  disabled={!canDoubleUp}
                  className="bix-button ghost"
                >
                  Double up!
                </button>
              </Tooltip>
            );
          })()}
        </div>

        <div className="bs-group">
          <label className="bix-label">Grid</label>
          <Dropdown
            value={String(resolution)}
            onChange={v => onResolutionChange(Number(v) as GridResolution)}
            options={RESOLUTIONS.map(r => ({ value: String(r.value), label: r.label }))}
            triggerClassName="bix-input bs-select"
          />
        </div>

        <div className="bs-group">
          <label className="bix-label">Zoom</label>
          <Dropdown
            value={String(zoom)}
            onChange={v => onZoomChange(Number(v))}
            options={ZOOM_LEVELS.map(z => ({ value: String(z), label: `${Math.round(z * 100)}%` }))}
            triggerClassName="bix-input bs-select"
          />
        </div>

        <div className="bs-group">
          <label className="bix-label">Key</label>
          <Dropdown
            value={song.key}
            onChange={v => onKeyChange(v as MusicalKey, song.scale)}
            options={ALL_KEYS.map(k => ({ value: k, label: k }))}
            triggerClassName="bix-input bs-select"
          />
          <Dropdown
            value={song.scale}
            onChange={v => onKeyChange(song.key, v as ScaleType)}
            options={ALL_SCALES.map(s => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) }))}
            triggerClassName="bix-input bs-select"
          />
        </div>

        <div className="bs-spacer" />

        <Tooltip text="Remove all tracks">
          <button
            onClick={() => {
              if (confirmClear) {
                onClearAll();
                setConfirmClear(false);
              } else {
                setConfirmClear(true);
                setTimeout(() => setConfirmClear(false), 3000);
              }
            }}
            className={confirmClear ? 'bix-button danger' : 'bix-button ghost'}
          >
            {confirmClear ? 'Sure?' : 'Clear'}
          </button>
        </Tooltip>

        <input
          ref={fileInputRef}
          type="file"
          accept=".beatshare,.json"
          className="hidden"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            try {
              const text = await file.text();
              const song = importFromFile(text);
              onOpenFile(song);
            } catch {
              // handled by parent via toast
            }
            e.target.value = '';
          }}
        />
      </div>
    </header>
  );
}
