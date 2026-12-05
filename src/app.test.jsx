import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import App from './App.jsx';
import { parseGiftParams } from './params';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('parseGiftParams', () => {
  it('returns festive defaults when params are missing', () => {
    const result = parseGiftParams('');
    expect(result).toMatchObject({
      to: 'Friend',
      from: 'Someone special',
      music: 'merry',
    });
    expect(result.msg).toContain('Merry Christmas');
    expect(result.q1).toBeTruthy();
  });

  it('overrides from query params and caps length', () => {
    const result = parseGiftParams('?to=Benita&from=Sam&msg=Hi&q1=Yo&music=off&bg=baubles');
    const long = 'y'.repeat(500);
    const longResult = parseGiftParams(`?msg=${long}&so=With all my love, Gas&track=/music/custom.mp3`);
    expect(longResult.msg).toBe(long);
    expect(longResult.so).toBe('With all my love, Gas');
    expect(longResult.track).toBe('/music/custom.mp3');
    expect(result.to).toBe('Benita');
    expect(result.from).toBe('Sam');
    expect(result.msg).toBe('Hi');
    expect(result.q1).toBe('Yo');
    expect(result.music).toBe('off');
  expect(result.bg).toBe('baubles');
    expect(parseGiftParams('?to=' + 'x'.repeat(300)).to).toHaveLength(80);
  });
});

describe('home page', () => {
  it('opens straight into the Christmas builder', () => {
    window.history.replaceState({}, '', '/');
    render(<App />);
    expect(screen.getByText('Christmas Wishes')).toBeTruthy();
    expect(screen.getByPlaceholderText('Benita')).toBeTruthy();
  });
});

describe('create flow (sender)', () => {
  beforeEach(() => {
    window.localStorage.removeItem('fj_draft');
  });

  it('shows combined sender + receiver fields on step 1', () => {
    window.history.replaceState({}, '', '/?create=1');
    render(<App />);
    expect(screen.getByText(/You're in!|Who is this gift for/)).toBeTruthy();
    expect(screen.getByPlaceholderText('Benita')).toBeTruthy();
    expect(screen.getByRole('button', { name: /continue to the message/i })).toBeTruthy();
  });

  it('uploads an audio file as the voice note', async () => {
    window.history.replaceState({}, '', '/?create=1');
    render(<App />);
    fireEvent.change(screen.getByPlaceholderText('Benita'), { target: { value: 'Leo' } });
    fireEvent.change(screen.getByPlaceholderText('Your name'), { target: { value: 'Sam' } });
    fireEvent.click(screen.getByRole('button', { name: /continue to the message/i }));
    const input = document.querySelector('input[type="file"][accept="audio/*"]');
    expect(input).toBeTruthy();
    const file = new File(['fake-audio'], 'note.mp3', { type: 'audio/mpeg' });
    fireEvent.change(input, { target: { files: [file] } });
    expect(await screen.findByText('Replace with an audio file')).toBeTruthy();
    expect(screen.getByLabelText('Play recording')).toBeTruthy();
  });

  it('fills message and notes from a mood tap, then previews', () => {
    window.history.replaceState({}, '', '/?create=1');
    render(<App />);
    fireEvent.change(screen.getByPlaceholderText('Benita'), { target: { value: 'Leo' } });
    fireEvent.change(screen.getByPlaceholderText('Your name'), { target: { value: 'Sam' } });
    fireEvent.click(screen.getByRole('button', { name: /continue to the message/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Grateful' }));
    expect(screen.getByDisplayValue(/Thank you for every kind word/)).toBeTruthy();

    // letter counter + need-a-spark caption + sign-off picker
    const area = screen.getByDisplayValue(/Thank you for every kind word/);
    expect(screen.getByText(`${area.value.length}/3000`)).toBeTruthy();
    expect(screen.getByText('Need a spark?')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /With all my love/ }));
    expect(screen.getByDisplayValue('With all my love, Sam')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: /Thank you for always being there/ })[0]);
    expect(screen.getByDisplayValue('Thank you for always being there.')).toBeTruthy();

    // voice recorder: mic button, 60s cap, saved-with-draft hint
    expect(screen.getByText(/record your voice/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Start recording' })).toBeTruthy();
    expect(screen.getByText(/up to 60 seconds/i)).toBeTruthy();

    // music: each track is its own row + has a preview play button
    expect(screen.getByRole('radiogroup', { name: 'Music' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: /We Wish You a Merry Christmas/ })).toBeTruthy();
    expect(screen.getByRole('radio', { name: /Velvet Ribbon Morning/ })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Jingle bells' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Off' })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Preview (We Wish|Velvet|Jingle)/ }).length).toBe(3);
    fireEvent.click(screen.getByRole('button', { name: 'Preview We Wish You a Merry Christmas' }));
    expect(screen.getByRole('button', { name: 'Pause We Wish You a Merry Christmas' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Pause We Wish You a Merry Christmas' }));
    expect(screen.getByRole('button', { name: 'Preview We Wish You a Merry Christmas' })).toBeTruthy();

    // selecting the velvet track
    fireEvent.click(screen.getByRole('radio', { name: /Velvet Ribbon Morning/ }));
    expect(screen.getByRole('radio', { name: /Velvet Ribbon Morning/ }).getAttribute('aria-checked')).toBe('true');

    // lavender music section with AI + upload option cards
    expect(document.querySelector('.music-section')).toBeTruthy();
    expect(document.querySelectorAll('.song-card').length).toBe(4);
    expect(screen.getByText('Create an AI song')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Create song' })).toBeTruthy();
    expect(screen.getByText('Upload your own audio')).toBeTruthy();
    expect(screen.getByPlaceholderText('or paste an audio link')).toBeTruthy();
    expect(document.querySelectorAll('.use-btn').length).toBe(4);

    // two card-background choices
    fireEvent.click(screen.getByRole('button', { name: /classic vintage/i }));
    expect(document.querySelector('.mini-preview.bg-baubles')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /golden baubles/i }));
    expect(document.querySelector('.mini-preview.bg-baubles')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /preview my gift/i }));
    expect(screen.getByText('A Gift for')).toBeTruthy();
    expect(screen.getByText('Leo')).toBeTruthy();
    expect(screen.getByRole('button', { name: /back to edit/i })).toBeTruthy();
  });

  it('requires both names before continuing to the message', () => {
    window.history.replaceState({}, '', '/?create=1');
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /continue to the message/i }));
    expect(screen.getByText(/fill in both names/i)).toBeTruthy();
    expect(screen.getByPlaceholderText('Benita')).toBeTruthy();

    fireEvent.change(screen.getByPlaceholderText('Benita'), { target: { value: 'Zara' } });
    fireEvent.change(screen.getByPlaceholderText('Your name'), { target: { value: 'Sam' } });
    expect(screen.queryByText(/fill in both names/i)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /continue to the message/i }));
    expect(screen.getByText('Write it with a tap')).toBeTruthy();
  });

  it('undoes and redoes message edits from the toolbar', () => {
    window.history.replaceState({}, '', '/?create=1');
    render(<App />);
    fireEvent.change(screen.getByPlaceholderText('Benita'), { target: { value: 'Zara' } });
    fireEvent.change(screen.getByPlaceholderText('Your name'), { target: { value: 'Sam' } });
    fireEvent.click(screen.getByRole('button', { name: /continue to the message/i }));

    const area = screen.getByPlaceholderText('Write your letter…');
    const initial = area.value;
    expect(screen.getByRole('button', { name: 'Undo' }).disabled).toBe(true);

    fireEvent.change(area, { target: { value: 'Hello' } });
    fireEvent.change(area, { target: { value: 'Hello world' } });
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(area.value).toBe(initial);
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }));
    expect(area.value).toBe('Hello world');
  });

  it('restores a saved draft and clears it with Start over', () => {
    window.localStorage.setItem(
      'fj_draft',
      JSON.stringify({
        to: 'Zara',
        sender: { name: 'Sam', whatsapp: '' },
        activeMood: 'Merry',
        msg: 'Saved words',
        notes: ['a', 'b', 'c'],
        music: 'velvet',
        bg: 'baubles',
        signoff: 'Love, Sam',
        customUrl: '',
        customName: '',
      }),
    );
    window.history.replaceState({}, '', '/?create=1');
    render(<App />);

    expect(screen.getByText(/draft restored/i)).toBeTruthy();
    expect(screen.getByPlaceholderText('Benita').value).toBe('Zara');
    expect(screen.getByPlaceholderText('Your name').value).toBe('Sam');

    fireEvent.click(screen.getByRole('button', { name: /start over/i }));
    expect(screen.queryByText(/draft restored/i)).toBeNull();
    expect(screen.getByPlaceholderText('Benita').value).toBe('');
    expect(screen.getByPlaceholderText('Your name').value).toBe('');
    expect(window.localStorage.getItem('fj_draft')).toBeNull();
  });
});

describe('gift journey (recipient)', () => {
  beforeEach(() => {
    window.history.replaceState({}, '', '/?to=Benita');
    vi.useFakeTimers();
  });

  const unbox = () => {
    fireEvent.pointerDown(screen.getByRole('button', { name: /press and hold the seal/i }));
    act(() => {
      vi.advanceTimersByTime(4200);
    });
  };

  it('greets the recipient and unboxes via the wax seal', () => {
    render(<App />);
    expect(screen.getByText('A Gift for')).toBeTruthy();
    expect(screen.getByText('Benita')).toBeTruthy();

    unbox();
    expect(screen.getByText(/Select a Card to Read/)).toBeTruthy();
    expect(screen.getByText('Chapter One • Appreciation')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Open letter I' })).toBeTruthy();
  });

  it('reads three fanned cards then opens the vintage card', () => {
    render(<App />);
    unbox();

    fireEvent.click(screen.getByRole('button', { name: 'Open letter I' }));
    expect(screen.getByText(/You make every day brighter/)).toBeTruthy();
    expect(document.querySelector('.nordic-sheet').textContent).not.toContain('Someone special');
    fireEvent.click(screen.getByRole('button', { name: /close/i }));

    fireEvent.click(screen.getByRole('button', { name: 'Open letter II' }));
    fireEvent.click(screen.getByRole('button', { name: /close/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Open letter III' }));
    fireEvent.click(screen.getByRole('button', { name: /close/i }));

    expect(screen.getByText(/All Three Notes Opened/)).toBeTruthy();
    fireEvent.pointerDown(screen.getByRole('button', { name: /press and hold to open your card/i }));
    act(() => {
      vi.advanceTimersByTime(4200);
    });
    act(() => {
      vi.advanceTimersByTime(1200);
    });
    act(() => {
      vi.advanceTimersByTime(8000);
    });
    expect(screen.getByText('Merry Christmas')).toBeTruthy();
    expect(screen.getByText('— Someone special')).toBeTruthy();
    expect(document.querySelector('.voice-strip')).toBeNull();
    expect(document.querySelector('.voice-btn')).toBeNull();
  });

  it('shows the voice card with the sender label only when a recording exists', () => {
    window.localStorage.removeItem('fj_draft');
    window.history.replaceState({}, '', '/?to=Benita&from=Sam');
    render(<App />);
    expect(document.querySelector('.voice-strip')).toBeNull();

    window.localStorage.setItem(
      'fj_draft',
      JSON.stringify({
        to: 'Benita',
        sender: { name: 'Sam' },
        msg: 'Hi',
        notes: ['a', 'b', 'c'],
        voiceRec: 'data:audio/webm;base64,AAAA',
      }),
    );

    unbox();
    fireEvent.click(screen.getByRole('button', { name: 'Open letter I' }));
    fireEvent.click(screen.getByRole('button', { name: /close/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Open letter II' }));
    fireEvent.click(screen.getByRole('button', { name: /close/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Open letter III' }));
    fireEvent.click(screen.getByRole('button', { name: /close/i }));
    fireEvent.pointerDown(screen.getByRole('button', { name: /press and hold to open your card/i }));
    act(() => {
      vi.advanceTimersByTime(4200);
    });
    act(() => {
      vi.advanceTimersByTime(1200);
    });
    act(() => {
      vi.advanceTimersByTime(8000);
    });

    const strip = document.querySelector('.voice-strip');
    expect(strip).toBeTruthy();
    expect(screen.getByText('Sam kept a message for you')).toBeTruthy();
    expect(screen.getByRole('button', { name: /play voice message/i })).toBeTruthy();
    expect(document.querySelector('.voice-btn')).toBeNull();
    window.localStorage.removeItem('fj_draft');
  });
});
