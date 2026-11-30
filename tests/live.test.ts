// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { connectOpenAIRealtime, type LiveState } from '../src/live.ts';
import type { Voice } from '../src/voice.ts';

class FakeChannel {
  readyState = 'open';
  sent: string[] = [];
  onmessage: ((e: { data: string }) => void) | null = null;
  onopen: (() => void) | null = null;
  send(data: string) { this.sent.push(data); }
  close() { this.readyState = 'closed'; }
  emit(event: object) { this.onmessage?.({ data: JSON.stringify(event) }); }
}

class FakePeer {
  static last: FakePeer;
  channel = new FakeChannel();
  remote: unknown;
  closed = false;
  connectionState = 'new';
  ontrack: ((e: { streams: unknown[] }) => void) | null = null;
  onconnectionstatechange: (() => void) | null = null;
  transceivers: unknown[] = [];
  constructor() { FakePeer.last = this; }
  addTransceiver(kind: string, init: unknown) { this.transceivers.push([kind, init]); }
  addTrack() {}
  createDataChannel(label: string) { expect(label).toBe('oai-events'); return this.channel; }
  async createOffer() { return { type: 'offer', sdp: 'v=0 offer' }; }
  async setLocalDescription() {}
  async setRemoteDescription(d: unknown) { this.remote = d; }
  close() { this.closed = true; }
}

function voice(): Voice & { attached: unknown[]; stopped: number } {
  const v = {
    attached: [] as unknown[],
    stopped: 0,
    level: () => 0,
    speaking: () => false,
    time: () => 0,
    play: async () => {},
    say: async () => {},
    attachStream(stream: unknown) { v.attached.push(stream); return () => {}; },
    onChange: () => () => {},
    stop() { v.stopped++; },
    destroy() {},
  };
  return v as never;
}

afterEach(() => vi.unstubAllGlobals());

describe('connectOpenAIRealtime', () => {
  it('trades SDP with the ephemeral key, maps events to states and transcripts, and cleans up', async () => {
    vi.stubGlobal('RTCPeerConnection', FakePeer);
    const fetchMock = vi.fn(async () => new Response('v=0 answer', { status: 201, headers: { 'content-type': 'application/sdp' } }));
    vi.stubGlobal('fetch', fetchMock);
    const states: LiveState[] = [];
    const lines: string[] = [];
    const v = voice();
    const talk = await connectOpenAIRealtime({
      token: async () => 'ek_test',
      voice: v,
      microphone: false,
      onState: (s) => states.push(s),
      onTranscript: (role, text) => lines.push(`${role}:${text}`),
    });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.openai.com/v1/realtime/calls');
    expect(init.body).toBe('v=0 offer');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer ek_test');
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/sdp');
    const peer = FakePeer.last;
    expect(peer.remote).toEqual({ type: 'answer', sdp: 'v=0 answer' });

    const stream = { id: 'remote' };
    peer.ontrack?.({ streams: [stream] });
    expect(v.attached).toEqual([stream]);

    peer.channel.onopen?.();
    peer.channel.emit({ type: 'input_audio_buffer.speech_started' });
    peer.channel.emit({ type: 'conversation.item.input_audio_transcription.completed', transcript: 'What is your name?' });
    peer.channel.emit({ type: 'output_audio_buffer.started' });
    peer.channel.emit({ type: 'response.output_audio_transcript.delta', delta: 'I am ' });
    peer.channel.emit({ type: 'response.output_audio_transcript.delta', delta: 'Hirut.' });
    peer.channel.emit({ type: 'output_audio_buffer.stopped' });
    expect(states).toEqual(['listening', 'hearing', 'speaking', 'listening']);
    expect(lines).toEqual(['user:What is your name?', 'assistant:I am ', 'assistant:Hirut.']);

    talk.sendText('hello');
    expect(peer.channel.sent.map((s) => JSON.parse(s).type)).toEqual(['conversation.item.create', 'response.create']);

    talk.close();
    expect(peer.closed).toBe(true);
    expect(v.stopped).toBe(1);
    expect(states.at(-1)).toBe('closed');
  });

  it('reports a refused session', async () => {
    vi.stubGlobal('RTCPeerConnection', FakePeer);
    vi.stubGlobal('fetch', vi.fn(async () => new Response('no', { status: 401 })));
    await expect(connectOpenAIRealtime({ token: async () => 'bad', voice: voice(), microphone: false })).rejects.toThrow('401');
    expect(FakePeer.last.closed).toBe(true);
  });
});
