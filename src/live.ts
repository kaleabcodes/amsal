import type { Voice } from './voice.ts';

export type LiveState = 'connecting' | 'listening' | 'hearing' | 'speaking' | 'closed';

export interface LiveTalkOptions {
  token: () => Promise<string>;
  voice: Voice;
  model?: string;
  url?: string;
  setup?: Record<string, unknown>;
  microphone?: boolean | MediaStream;
  onTranscript?: (role: 'user' | 'assistant', text: string) => void;
  onTurnEnd?: () => void;
  onState?: (state: LiveState) => void;
  onError?: (error: Error) => void;
}

export interface LiveTalk {
  readonly state: LiveState;
  micLevel(): number;
  sendText(text: string): void;
  mute(muted: boolean): void;
  close(): void;
}

const isStream = (value: unknown): value is MediaStream => typeof MediaStream !== 'undefined' && value instanceof MediaStream;

const GEMINI_LIVE_URL = 'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained';
const MIC_RATE = 16000;

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

function fromBase64(data: string): Uint8Array {
  const binary = atob(data);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

const WORKLET = `class AmsalMic extends AudioWorkletProcessor {
  process(inputs) { const ch = inputs[0] && inputs[0][0]; if (ch) this.port.postMessage(ch.slice(0)); return true; }
}
registerProcessor('amsal-mic', AmsalMic);`;

export async function connectGeminiLive(options: LiveTalkOptions): Promise<LiveTalk> {
  const { voice } = options;
  let state: LiveState = 'connecting';
  let muted = false;
  let level = 0;
  let closed = false;
  let mic: MediaStream | null = null;
  let ownMic = false;
  let ctx: AudioContext | null = null;
  let node: AudioWorkletNode | null = null;
  let pending: number[] = [];
  let heard = 0;

  const set = (next: LiveState) => {
    if (state === next || (closed && next !== 'closed')) return;
    state = next;
    options.onState?.(next);
  };
  const fail = (error: unknown) => options.onError?.(error instanceof Error ? error : new Error(String(error)));

  const token = await options.token();
  const ws = new WebSocket(`${options.url ?? GEMINI_LIVE_URL}?access_token=${encodeURIComponent(token)}`);

  const send = (message: unknown) => {
    if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(message));
  };

  const sendAudio = (samples: Float32Array, rate: number) => {
    const ratio = rate / MIC_RATE;
    let sum = 0;
    for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
    level = Math.min(1, Math.max(0, (Math.sqrt(sum / samples.length) - 0.01) * 8));
    if (level > 0.08) heard = 0;
    for (let i = 0; i < samples.length / ratio; i++) {
      const from = Math.floor(i * ratio), to = Math.min(samples.length, Math.floor((i + 1) * ratio));
      let acc = 0;
      for (let j = from; j < to; j++) acc += samples[j];
      pending.push(acc / Math.max(1, to - from));
    }
    if (pending.length < MIC_RATE / 10) return;
    const pcm = new Int16Array(pending.length);
    for (let i = 0; i < pending.length; i++) pcm[i] = Math.max(-32768, Math.min(32767, Math.round(pending[i] * 32767)));
    pending = [];
    if (muted) return;
    send({ realtimeInput: { audio: { data: toBase64(new Uint8Array(pcm.buffer)), mimeType: `audio/pcm;rate=${MIC_RATE}` } } });
    if (state !== 'speaking') set(level > 0.08 ? 'hearing' : 'listening');
  };

  const startMic = async () => {
    if (options.microphone === false) return;
    mic = isStream(options.microphone) ? options.microphone : await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } });
    ownMic = !(isStream(options.microphone));
    ctx = new AudioContext();
    const url = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' }));
    try {
      await ctx.audioWorklet.addModule(url);
    } finally {
      URL.revokeObjectURL(url);
    }
    const source = ctx.createMediaStreamSource(mic);
    node = new AudioWorkletNode(ctx, 'amsal-mic');
    const rate = ctx.sampleRate;
    node.port.onmessage = (event: MessageEvent<Float32Array>) => sendAudio(event.data, rate);
    source.connect(node);
  };

  const handle = (message: Record<string, any>) => {
    if (message.setupComplete) {
      set('listening');
      startMic().catch(fail);
      return;
    }
    const content = message.serverContent;
    if (!content) return;
    if (content.interrupted) {
      voice.stop();
      set('listening');
    }
    for (const part of content.modelTurn?.parts ?? []) {
      const inline = part.inlineData;
      if (!inline?.data || !String(inline.mimeType ?? '').startsWith('audio/pcm')) continue;
      const rate = Number(/rate=(\d+)/.exec(inline.mimeType)?.[1] ?? 24000);
      const bytes = fromBase64(inline.data);
      voice.stream?.(new Int16Array(bytes.buffer, bytes.byteOffset, Math.floor(bytes.byteLength / 2)), rate);
      set('speaking');
    }
    if (content.inputTranscription?.text) options.onTranscript?.('user', content.inputTranscription.text);
    if (content.outputTranscription?.text) options.onTranscript?.('assistant', content.outputTranscription.text);
    if (content.turnComplete) options.onTurnEnd?.();
  };

  const offVoice = voice.onChange((speaking) => {
    if (!speaking && state === 'speaking') set('listening');
  });

  await new Promise<void>((resolve, reject) => {
    ws.onopen = () => {
      send({ setup: { model: `models/${options.model ?? 'gemini-3.8-live'}`, ...options.setup } });
      resolve();
    };
    ws.onerror = () => reject(new Error('amsal/live: could not connect to the live voice service.'));
  });
  ws.onerror = () => fail(new Error('amsal/live: the live voice connection failed.'));
  ws.onmessage = async (event) => {
    try {
      const text = typeof event.data === 'string' ? event.data : await (event.data as Blob).text();
      handle(JSON.parse(text));
    } catch (error) {
      fail(error);
    }
  };
  ws.onclose = () => talk.close();

  const talk: LiveTalk = {
    get state() {
      return state;
    },
    micLevel: () => {
      heard += 1;
      return heard > 30 ? 0 : level;
    },
    sendText(text) {
      send({ realtimeInput: { text } });
    },
    mute(next) {
      muted = next;
    },
    close() {
      if (closed) return;
      closed = true;
      offVoice();
      voice.stop();
      node?.port.close();
      node?.disconnect();
      if (ownMic) mic?.getTracks().forEach((t) => t.stop());
      void ctx?.close();
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) ws.close();
      state = 'closed';
      options.onState?.('closed');
    },
  };
  return talk;
}

export interface OpenAIRealtimeOptions extends Omit<LiveTalkOptions, 'model' | 'setup'> {
  url?: string;
}

export async function connectOpenAIRealtime(options: OpenAIRealtimeOptions): Promise<LiveTalk> {
  const { voice } = options;
  let state: LiveState = 'connecting';
  let closed = false;
  let muted = false;
  const set = (next: LiveState) => {
    if (state === next || (closed && next !== 'closed')) return;
    state = next;
    options.onState?.(next);
  };
  const fail = (error: unknown) => options.onError?.(error instanceof Error ? error : new Error(String(error)));

  const token = await options.token();
  const pc = new RTCPeerConnection();
  const mic = isStream(options.microphone) ? options.microphone : options.microphone === false ? null : await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  const ownMic = !!mic && !(isStream(options.microphone));
  const track = mic?.getAudioTracks()[0];
  if (track) pc.addTrack(track, mic!);
  else pc.addTransceiver('audio', { direction: 'recvonly' });

  let micCtx: AudioContext | null = null;
  let micAnalyser: AnalyserNode | null = null;
  let micBuffer: Float32Array<ArrayBuffer> | null = null;
  if (mic) {
    micCtx = new AudioContext();
    micAnalyser = micCtx.createAnalyser();
    micAnalyser.fftSize = 1024;
    micBuffer = new Float32Array(micAnalyser.fftSize);
    micCtx.createMediaStreamSource(mic).connect(micAnalyser);
  }

  const player = document.createElement('audio');
  player.autoplay = true;
  let detach: (() => void) | null = null;
  pc.ontrack = (event) => {
    const [stream] = event.streams;
    if (!stream) return;
    player.srcObject = stream;
    void Promise.resolve().then(() => player.play()).catch(() => {});
    detach?.();
    detach = voice.attachStream(stream);
  };

  const channel = pc.createDataChannel('oai-events');
  channel.onmessage = (event) => {
    let message: Record<string, any>;
    try {
      message = JSON.parse(String(event.data));
    } catch {
      return;
    }
    switch (message.type) {
      case 'output_audio_buffer.started':
        set('speaking');
        break;
      case 'output_audio_buffer.stopped':
      case 'output_audio_buffer.cleared':
        set('listening');
        break;
      case 'input_audio_buffer.speech_started':
        set('hearing');
        break;
      case 'input_audio_buffer.speech_stopped':
        if (state === 'hearing') set('listening');
        break;
      case 'response.output_audio_transcript.delta':
        if (message.delta) options.onTranscript?.('assistant', message.delta);
        break;
      case 'conversation.item.input_audio_transcription.completed':
        if (message.transcript) options.onTranscript?.('user', message.transcript);
        break;
      case 'response.done':
        options.onTurnEnd?.();
        break;
      case 'error':
        fail(new Error(message.error?.message ?? 'amsal/live: the realtime session reported an error.'));
        break;
    }
  };
  channel.onopen = () => set('listening');

  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);
  const answer = await fetch(options.url ?? 'https://api.openai.com/v1/realtime/calls', {
    method: 'POST',
    body: offer.sdp,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/sdp' },
  });
  if (!answer.ok) {
    pc.close();
    if (ownMic) mic?.getTracks().forEach((t) => t.stop());
    void micCtx?.close();
    throw new Error(`amsal/live: the realtime service answered ${answer.status}.`);
  }
  await pc.setRemoteDescription({ type: 'answer', sdp: await answer.text() });
  pc.onconnectionstatechange = () => {
    if (pc.connectionState === 'failed') fail(new Error('amsal/live: the realtime connection failed.'));
    if (pc.connectionState === 'failed' || pc.connectionState === 'closed') talk.close();
  };

  const talk: LiveTalk = {
    get state() {
      return state;
    },
    micLevel() {
      if (!micAnalyser || !micBuffer || muted) return 0;
      micAnalyser.getFloatTimeDomainData(micBuffer);
      let sum = 0;
      for (let i = 0; i < micBuffer.length; i++) sum += micBuffer[i] * micBuffer[i];
      return Math.min(1, Math.max(0, (Math.sqrt(sum / micBuffer.length) - 0.01) * 8));
    },
    sendText(text) {
      if (channel.readyState !== 'open') return;
      channel.send(JSON.stringify({ type: 'conversation.item.create', item: { type: 'message', role: 'user', content: [{ type: 'input_text', text }] } }));
      channel.send(JSON.stringify({ type: 'response.create' }));
    },
    mute(next) {
      muted = next;
      if (track) track.enabled = !next;
    },
    close() {
      if (closed) return;
      closed = true;
      detach?.();
      voice.stop();
      player.srcObject = null;
      channel.close();
      pc.close();
      if (ownMic) mic?.getTracks().forEach((t) => t.stop());
      void micCtx?.close();
      state = 'closed';
      options.onState?.('closed');
    },
  };
  return talk;
}
