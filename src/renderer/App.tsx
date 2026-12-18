import { useCallback, useEffect, useRef, useState } from 'react';
import { CrashReportDialog } from '@/components/feedback/crash-report-dialog';
import { FeedbackDialog } from '@/components/feedback/feedback-dialog';
import { Home, type HomeFocusTarget } from '@/components/home/home';
import { DeviceView } from '@/components/device/device-view';
import { SettingsView } from '@/components/settings/settings-view';
import { pendingCrash } from '@/gateway/crash-report';
import { useDevices } from '@/gateway/devices';
import { useOpenFeedbackRequests } from '@/gateway/feedback';
import { useAppSettings, useOpenDeviceRequests } from '@/gateway/settings';
import type { PendingCrashResponse } from '@/gen/crash_report';

const isMac = navigator.userAgent.includes('Mac');

interface HomeState {
  scrollLeft: number;
  focus: HomeFocusTarget;
}

type Screen =
  | { type: 'devices' }
  | { type: 'settings' }
  | { type: 'device'; deviceId: string };

/**
 * Chooses the active screen and connects shared device and app settings to it.
 */
export default function App() {
  const { devices, failed } = useDevices();
  const { settings, update } = useAppSettings();

  const [screen, setScreen] = useState<Screen>({ type: 'devices' });
  const [homeState, setHomeState] = useState<HomeState>({
    scrollLeft: 0,
    focus: null,
  });

  const [crash, setCrash] = useState<PendingCrashResponse | null>(null);
  useEffect(() => {
    void pendingCrash().then(setCrash);
  }, []);

  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const openFeedback = useCallback(() => {
    // The form would open behind a dialog that is already in the top layer.
    if (!document.querySelector('dialog[open]')) setIsFeedbackOpen(true);
  }, []);

  const mainRef = useRef<HTMLElement>(null);
  const restoreHomeFocus = useRef(false);

  const activeDevice =
    screen.type === 'device'
      ? (devices?.find((device) => device.id === screen.deviceId) ?? null)
      : null;
  const screenKey = screen.type === 'device' ? `${screen.type}:${screen.deviceId}` : screen.type;

  const theme = settings?.theme ?? 'system';
  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)');

    const apply = () => {
      const resolved = theme === 'system' ? (media.matches ? 'dark' : 'light') : theme;
      document.documentElement.classList.remove('light', 'dark');
      document.documentElement.classList.add(resolved);
    };

    apply();
    if (theme !== 'system') return;

    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);

  const openDevice = useCallback((deviceId: string, scrollLeft?: number) => {
    setHomeState((current) => ({
      scrollLeft: scrollLeft ?? current.scrollLeft,
      focus: { type: 'device', id: deviceId },
    }));
    setScreen({ type: 'device', deviceId });
  }, []);

  useOpenDeviceRequests(openDevice);
  useOpenFeedbackRequests(openFeedback);

  useEffect(() => {
    if (screen.type === 'devices' && restoreHomeFocus.current) {
      restoreHomeFocus.current = false;
      return;
    }
    mainRef.current?.focus();
  }, [screen]);

  const openSettings = (scrollLeft: number) => {
    setHomeState({ scrollLeft, focus: { type: 'settings' } });
    setScreen({ type: 'settings' });
  };

  const backToDevices = () => {
    restoreHomeFocus.current = true;
    setScreen({ type: 'devices' });
  };

  const handleDeviceRemoved = () => {
    setHomeState((current) => ({ ...current, focus: null }));
    setScreen({ type: 'devices' });
  };

  return (
    <div className="flex h-screen flex-col">
      {isMac && <div className="window-drag-region h-7 shrink-0" />}
      <main ref={mainRef} tabIndex={-1} className="flex-1 overflow-hidden pt-6 outline-hidden">
        {failed && (
          <p className="mx-auto max-w-3xl px-8 pb-4 text-sm text-destructive">
            Lost contact with the device service. Restart the app to reconnect.
          </p>
        )}
        {devices !== null && (
          <div
            key={screenKey}
            className="h-full animate-in fade-in duration-200 motion-reduce:animate-none"
          >
            {screen.type === 'settings' ? (
              <SettingsView
                settings={settings}
                update={update}
                onSendFeedback={openFeedback}
                onBack={backToDevices}
              />
            ) : activeDevice ? (
              <DeviceView
                device={activeDevice}
                onRemoved={handleDeviceRemoved}
                onBack={backToDevices}
              />
            ) : (
              <Home
                devices={devices}
                initialScrollLeft={homeState.scrollLeft}
                restoreFocus={homeState.focus}
                onOpen={openDevice}
                onOpenSettings={openSettings}
              />
            )}
          </div>
        )}
      </main>
      {isFeedbackOpen && <FeedbackDialog onClose={() => setIsFeedbackOpen(false)} />}
      {crash && <CrashReportDialog crash={crash} onClose={() => setCrash(null)} />}
    </div>
  );
}
