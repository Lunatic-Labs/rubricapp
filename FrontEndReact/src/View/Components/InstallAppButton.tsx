/**
 * "Install App" / "Add to Home Screen" button.
 *
 * Self-contained: decides its own visibility (hidden once the app is
 * already installed) and its own behavior, so it can be dropped into any
 * page without that page needing to know anything about install prompts
 * itself.
 *
 * Two different behaviors depending on what the browser actually supports:
 *   - Chromium browsers (Chrome, Edge, ...) fire beforeinstallprompt, so a
 *     click triggers the browser's own real, one-tap install prompt.
 *   - Safari and Firefox have no such API at all -- a click instead opens
 *     a dialog with manual instructions, since there's no way to trigger
 *     their install flow (or, for Firefox, no install flow to trigger).
 */

import { useState, useSyncExternalStore } from 'react';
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
} from '../../utils/installPrompt';

function InstallAppButton() {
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
        // No real prompt available (Safari/Firefox, or a Chromium browser
        // that hasn't fired beforeinstallprompt yet) -- fall back to
        // manual, platform-specific instructions instead.
        setManualDialogOpen(true);
    };

    const platform = getManualInstallPlatform();

    return (
        <>
            <Button
                variant="contained"
                className="primary-color"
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
                    {platform === 'ios-safari' ? (
                        <Box>
                            <Typography sx={{ mb: 1 }}>
                                To add SkillBuilder to your Home Screen:
                            </Typography>
                            <Typography component="ol" sx={{ pl: 3 }}>
                                <li>
                                    Tap the Share button{' '}
                                    <IosShareIcon fontSize="small" sx={{ verticalAlign: 'middle' }} />{' '}
                                    in Safari&apos;s toolbar.
                                </li>
                                <li>
                                    Scroll down and tap &quot;Add to Home Screen&quot;{' '}
                                    <AddBoxIcon fontSize="small" sx={{ verticalAlign: 'middle' }} />.
                                </li>
                                <li>Tap &quot;Add&quot; in the top right.</li>
                            </Typography>
                        </Box>
                    ) : (
                        <Typography>
                            This browser doesn&apos;t support installing SkillBuilder as an app.
                            Try opening this page in Chrome, Edge, or Safari instead.
                        </Typography>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}

export default InstallAppButton;
