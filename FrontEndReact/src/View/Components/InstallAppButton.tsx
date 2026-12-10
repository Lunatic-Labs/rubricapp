/**
 * "Install App" / "Add to Home Screen" button.
 *
 * Self-contained: decides its own visibility (hidden once the app is
 * already installed) and its own behavior, so it can be dropped into any
 * page without that page needing to know anything about install prompts
 * itself.
 *
 * When a real native prompt is already in hand (Chromium, after
 * beforeinstallprompt has fired), a click triggers it directly. Otherwise
 * -- no native prompt fired yet, it was already consumed by an earlier
 * attempt, or the browser never fires one at all -- a click opens a
 * dialog with manual instructions instead, specific to whichever real
 * path that browser/platform actually has (see installPrompt.ts's
 * getManualInstallPlatform()); only a browser with no install path
 * whatsoever gets a plain "not supported" message.
 */

import { useState, useSyncExternalStore, ReactNode } from 'react';
import { Button, Dialog, DialogContent, Typography, Box } from '@mui/material';
import GetAppIcon from '@mui/icons-material/GetApp';
import IosShareIcon from '@mui/icons-material/IosShare';
import AddBoxIcon from '@mui/icons-material/AddBox';
import DialogTitleWithClose from './DialogTitleWithCloseButton';
import {
    subscribe,
    getCanPromptSnapshot,
    getInstalledSnapshot,
    promptInstall,
    getManualInstallPlatform,
    ManualInstallPlatform,
} from '../../utils/installPrompt';

function renderManualInstructions(platform: ManualInstallPlatform): ReactNode {
    switch (platform) {
        case 'ios':
            return (
                <Box>
                    <Typography sx={{ mb: 1 }}>
                        To add SkillBuilder to your Home Screen:
                    </Typography>
                    <Typography component="ol" sx={{ pl: 3 }}>
                        <li>
                            Tap the Share button{' '}
                            <IosShareIcon fontSize="small" sx={{ verticalAlign: 'middle' }} />{' '}
                            in your browser&apos;s toolbar.
                        </li>
                        <li>
                            Scroll down and tap &quot;Add to Home Screen&quot;{' '}
                            <AddBoxIcon fontSize="small" sx={{ verticalAlign: 'middle' }} />.
                        </li>
                        <li>Tap &quot;Add&quot; in the top right.</li>
                    </Typography>
                </Box>
            );
        case 'ios-webview':
            return (
                <Typography>
                    This page is open inside another app, which can&apos;t install
                    SkillBuilder directly. Open this page in Safari to install it
                    from there.
                </Typography>
            );
        case 'macos-safari':
            return (
                <Box>
                    <Typography sx={{ mb: 1 }}>
                        To add SkillBuilder to your Dock (needs macOS Sonoma (14) or later):
                    </Typography>
                    <Typography component="ol" sx={{ pl: 3 }}>
                        <li>Open the <strong>File</strong> menu in Safari&apos;s menu bar, at the top of your screen.</li>
                        <li>Choose &quot;Add to Dock&hellip;&quot;</li>
                        <li>Click &quot;Add&quot; in the dialog that appears.</li>
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
                        Don&apos;t see &quot;Add to Dock&quot;? Your Mac is probably running
                        a version of macOS older than Sonoma &mdash; try Chrome or Edge
                        instead, or update macOS to use this feature.
                    </Typography>
                </Box>
            );
        case 'macos-safari-old':
            return (
                <Typography>
                    Adding SkillBuilder to your Dock needs both Safari 17 and
                    macOS Sonoma (14) or later. Updating Safari alone won&apos;t
                    enable it on an older macOS &mdash; try Chrome or Edge
                    instead, or update macOS to use this feature.
                </Typography>
            );
        case 'android-firefox':
            return (
                <Box>
                    <Typography sx={{ mb: 1 }}>
                        To install SkillBuilder:
                    </Typography>
                    <Typography component="ol" sx={{ pl: 3 }}>
                        <li>Tap the menu button (&#8942;) in Firefox&apos;s toolbar.</li>
                        <li>Tap &quot;Install&quot;.</li>
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
                        This option isn&apos;t available on every version of Firefox.
                    </Typography>
                </Box>
            );
        case 'windows-firefox':
            return (
                <Box>
                    <Typography sx={{ mb: 1 }}>
                        Recent versions of Firefox (143 and newer) can install SkillBuilder
                        to your taskbar:
                    </Typography>
                    <Typography component="ol" sx={{ pl: 3 }}>
                        <li>Open Firefox&apos;s menu (&#9776;).</li>
                        <li>Look for &quot;Install this site as an app.&quot;</li>
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
                        If you don&apos;t see that option, your version of Firefox doesn&apos;t
                        support it yet.
                    </Typography>
                </Box>
            );
        case 'chromium':
            return (
                <Typography>
                    This browser supports installing SkillBuilder as an app. Look for an
                    install icon in your address bar, or open the browser&apos;s menu and
                    look for &quot;Install app&quot; (sometimes labeled &quot;Add to Home
                    screen&quot;).
                </Typography>
            );
        case 'android-webview':
            return (
                <Typography>
                    This page is open inside another app, which can&apos;t install
                    SkillBuilder directly. Open this page in Chrome (or your regular
                    browser app) to install it from there.
                </Typography>
            );
        case 'unsupported':
        default:
            return (
                <Typography>
                    This browser doesn&apos;t support installing SkillBuilder as an app.
                    Try opening this page in Chrome, Edge, or Safari instead.
                </Typography>
            );
    }
}

interface InstallAppButtonProps {
    size?: 'small' | 'medium';
}

function InstallAppButton({ size = 'medium' }: InstallAppButtonProps) {
    const canPrompt = useSyncExternalStore(subscribe, getCanPromptSnapshot);
    const installed = useSyncExternalStore(subscribe, getInstalledSnapshot);
    const [manualDialogOpen, setManualDialogOpen] = useState(false);

    if (installed) {
        return null;
    }

    const handleClick = async () => {
        if (canPrompt) {
            await promptInstall();
            return;
        }
        // No real prompt currently in hand -- fall back to manual,
        // platform-specific instructions instead.
        setManualDialogOpen(true);
    };

    const platform = getManualInstallPlatform();

    return (
        <>
            <Button
                variant="contained"
                className="primary-color"
                size={size}
                startIcon={<GetAppIcon />}
                onClick={handleClick}
                data-testid="install-app-button"
            >
                Install App
            </Button>
            <Dialog
                maxWidth="xs"
                fullWidth
                open={manualDialogOpen}
                onClose={() => setManualDialogOpen(false)}
            >
                <DialogTitleWithClose
                    onClose={() => setManualDialogOpen(false)}
                    testId="install-app-dialog-close"
                >
                    Install SkillBuilder
                </DialogTitleWithClose>
                <DialogContent>
                    {renderManualInstructions(platform)}
                </DialogContent>
            </Dialog>
        </>
    );
}

export default InstallAppButton;
