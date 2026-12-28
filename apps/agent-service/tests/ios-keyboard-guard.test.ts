import { AsyncLocalStorage } from "node:async_hooks";
import { describe, expect, test } from "bun:test";
import { resolveDeviceProfile } from "@lusor/local/device-profile";
import { createInteractEngine } from "@lusor/local/interact-engine";
import type { ShellCommandResult } from "../src/extensions/mobile-use/dispatch.js";
import { registerIos } from "../src/extensions/mobile-use/ios.js";
import type { MobileSession } from "../src/extensions/mobile-use/session.js";

/**
 * Build a successful ShellCommandResult fixture.
 * @param commandId Synthetic command identifier.
 * @param capture Optional captured bridge payload.
 * @returns Successful ShellCommandResult object.
 */
function okCommand(commandId: string, capture?: unknown): ShellCommandResult {
  return {
    ok: true,
    stdout: "",
    stderr: "",
    exit_code: 0,
    command_id: commandId,
    ...(capture !== undefined ? { capture } : {}),
  };
}

interface StateReply {
  tree: string;
  keyboardVisible: boolean;
}

interface DispatchedCall {
  verb: string;
  params: Record<string, unknown>;
}

/**
 * Build an isolated iOS transport test harness.
 * @param opts Scripted UI states and verb overrides.
 * @returns Harness with transport, engine, and calls.
 */
function makeIosHarness(opts: {
  states: StateReply[];
  onVerb?: (verb: string, params: Record<string, unknown>, callIndex: number) => ShellCommandResult | undefined;
}) {
  const calls: DispatchedCall[] = [];
  let stateIndex = 0;

  const session: Record<string, unknown> = {
    config: {
      platform: "ios",
      session_id: "s-ios-kb-guard",
      stealth_input: false,
      adb_post_delay_ms: 0,
      halt_on_interruption: false,
    },
    typedSecretValues: new Set<string>(),
    redactSecretsFromString: (s: string) => s,
    deviceClock: { ready: async () => {} },
    ensureScrubRegistryComplete: async () => null,
    takeEarlyScreenIo: () => undefined,
    console: { log: () => {}, info: () => {}, warn: () => {}, error: () => {} },
    pi: { on: () => {} },
    noteCaptureForSaveHold: async () => {},
    elementsShowRegisteredValue: () => false,
    noteScreen: () => {},
    noteScreenRead: () => {},
    readElementIds: () => {},
    keepStreamShot: async () => ({ ok: true as const }),
    screenReaderFor: async () => null,
    readScreenWithApp: async () => {
      throw new Error("unexpected screen reader call");
    },
    commitScreenRead: async () => {},
    SCREEN_READ_FAILED_TEXT: "screen unread",
    registerToolMU: () => {},
    byokScreen: false,
    screenSession: false,
    deviceReadFields: () => ({}),
    deviceProgressField: () => undefined,
    processProgressField: async () => {},
    screenSnapshotResult: async () => ({ content: [], details: {} }),
    byokScreenSnapshot: async () => ({ content: [], details: {} }),
    noteDeviceRead: (_id: string, res: unknown) => res,
    firstScreenAsTheAppReads: () => {},
    readPolicy: { base: "tree" },
    deviceProfile: async () =>
      resolveDeviceProfile({ platform: "ios", route: "ios_wda", readMode: "tree", swipeCatchSchema: 1 }),
    screenReaderNow: () => null,
    readIsCurrent: () => false,
    iosTakesHidKeys: async () => true,
    screenshotsBlocked: () => false,
    sleepWithAbort: async () => false,
    launching: async (_app: string, run: () => Promise<unknown>) => run(),
    sessionShotCache: { clear: () => {}, get: async () => null },
    sessionCheckerProblem: () => "disabled",
    jevAskEgress: async () => {
      throw new Error("unexpected checker call");
    },
    onJudgeUsage: () => {},
    dispatchContext: new AsyncLocalStorage(),
    iosTapGestureRefusal: async () => null,
    shellDispatchOutcome: (r: ShellCommandResult) =>
      r.ok ? { ok: true } : { ok: false, error: r.error_message, ...(r.unsupported ? { unsupported: true } : {}) },
    IOS_READ_CAP: 512,
    pictureReader: null,
    registerDeviceMode: () => {},
    deviceScriptHooks: () => ({}),
    interactEngine: undefined,
    egress: { scrub: (s: string) => s, project: (s: string) => s, hasSecret: () => false },
    provenance: { note: () => "" },
    typeVaultSecret: async () => ({ content: [], details: {} }),
    probeForegroundApp: async () => null,
    mapShot: async () => ({ error: "disabled" }),
    captureForScreen: async () => null,
    frameTakenAt: new WeakMap(),
    markDeviceMutation: () => {},
    awaitReplayCapturesBeforeMutation: async () => {},
    IOS_TYPED_LINE_PT: 16,
    deviceMutationSeq: 1,
    deviceMutationAtMs: 0,
    lastInputAckAtMs: 0,
    iosReadSettles: true,
    latestReadIsTree: true,
    lastInteractiveElements: [],
    lastCaptureNodes: [],
    matchTypedField: () => undefined,
    maybeCapture: async () => null,
    enrichChromeOnlyTree: async () => null,
    typedValueMatches: () => true,
    typeMismatchMessage: () => "",
    typedLiteralNote: () => "",
    logTypeRetry: () => {},
    dispatchTypedVerb: async (
      verb: string,
      params: Record<string, unknown>,
      _signal?: AbortSignal,
      options?: Record<string, unknown>,
    ): Promise<ShellCommandResult> => {
      const idx = calls.length;
      calls.push({ verb, params: { ...params } });
      if (verb !== "get_ui_state" && options?.alreadyBumpedSeq === undefined) {
        session.deviceMutationSeq = Number(session.deviceMutationSeq) + 1;
      }
      const custom = opts.onVerb?.(verb, params, idx);
      if (custom) return custom;
      if (verb === "get_ui_state") {
        const reply = opts.states[Math.min(stateIndex, opts.states.length - 1)]!;
        stateIndex += 1;
        return okCommand(`state-${stateIndex}`, {
          a11y_tree: reply.tree,
          phone_state: {
            packageName: "com.example.app",
            keyboardVisible: reply.keyboardVisible,
          },
          device_context: { screen_bounds: { width: 402, height: 874 } },
        });
      }
      return okCommand(`cmd-${idx}`);
    },
  };

  registerIos(session as unknown as MobileSession);
  const transport = (session as unknown as MobileSession).activeTransport!;
  const engine = createInteractEngine(transport);
  session.interactEngine = engine;
  return { transport, engine, calls };
}

const KEYS_BLOCK = [
  "  Key, {{3.0, 583.0}, {34.0, 42.0}}, label: 'q'",
  "  Key, {{43.0, 583.0}, {34.0, 42.0}}, label: 'w'",
  "  Key, {{83.0, 583.0}, {34.0, 42.0}}, label: 'e'",
  "  Key, {{290.0, 745.0}, {108.0, 42.0}}, label: 'return'",
].join("\n");

describe("iOS keyboardGuard scroll clamping and cache invalidation", () => {
  test("scroll stays above keyboard using live Key frames from captureIosUiState", async () => {
    const tree = [
      "Application, identifier: 'com.example.app', label: 'Form App'",
      "  TextField, {{28.0, 446.0}, {346.0, 25.0}}, placeholderValue: 'Business Name', value: Acme Co, Keyboard Focused",
      KEYS_BLOCK,
    ].join("\n");
    const { engine, calls } = makeIosHarness({
      states: [{ tree, keyboardVisible: true }],
    });

    await engine.read({ fresh: true });
    const res = await engine.scroll({ direction: "down", raw: true, capture: false });
    expect(res.ok).toBe(true);
    const swipe = calls.find((c) => c.verb === "swipe");
    expect(swipe).toBeDefined();
    expect(Number(swipe?.params.startY)).toBeLessThanOrEqual(519);
    expect(Number(swipe?.params.endY)).toBeLessThan(Number(swipe?.params.startY));
  });

  test("keyboardGuard clears cached state after open_app, stop, and home with capture: false", async () => {
    const tree = [
      "Application, identifier: 'com.example.app', label: 'Form App'",
      "  TextField, {{28.0, 446.0}, {346.0, 25.0}}, value: Acme Co, Keyboard Focused",
      KEYS_BLOCK,
    ].join("\n");
    const { transport, engine, calls } = makeIosHarness({
      states: [{ tree, keyboardVisible: true }],
    });

    await engine.read({ fresh: true });
    expect(transport.keyboardGuard?.(null)).toBeDefined();

    await engine.open({ app: "com.apple.Preferences", raw: true, capture: false });
    expect(transport.keyboardGuard?.(null)).toBeUndefined();

    const scrollAfterOpen = await engine.scroll({ direction: "down", raw: true, capture: false });
    expect(scrollAfterOpen.ok).toBe(true);
    const swipeAfterOpen = calls.find((c) => c.verb === "swipe");
    expect(Number(swipeAfterOpen?.params.startY)).toBeGreaterThan(600);

    await engine.read({ fresh: true });
    expect(transport.keyboardGuard?.(null)).toBeDefined();

    await engine.stop({ app: "com.example.app", raw: true, capture: false });
    expect(transport.keyboardGuard?.(null)).toBeUndefined();

    await engine.read({ fresh: true });
    expect(transport.keyboardGuard?.(null)).toBeDefined();

    await engine.home({ raw: true, capture: false });
    expect(transport.keyboardGuard?.(null)).toBeUndefined();
  });

  test("keyboardGuard returns undefined for screenshot-only screens and clears cached visibility on failed reads", async () => {
    let failStateRead = false;
    const noKeysTree = "Application, identifier: 'com.example.app', label: 'Form App'\n  TextField, {{28.0, 446.0}, {346.0, 25.0}}";
    const { transport, engine } = makeIosHarness({
      states: [{ tree: noKeysTree, keyboardVisible: true }],
      onVerb: (verb) => (verb === "get_ui_state" && failStateRead ? { ok: false, error_message: "timeout" } : undefined),
    });

    const { screen } = await engine.read({ fresh: true });
    expect(transport.keyboardGuard?.(screen)).toBeDefined();
    expect(transport.keyboardGuard?.({ ...screen, source: "screen" })).toBeUndefined();

    failStateRead = true;
    await expect(engine.read({ fresh: true })).rejects.toThrow();
    expect(transport.keyboardGuard?.(null)).toBeUndefined();
  });
});
