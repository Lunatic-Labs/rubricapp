import { Component } from 'react';
import Cookies from 'universal-cookie';
import { apiUrl } from '../../App';
import { MenuItem, ListItemIcon} from '@mui/material';
import LogoutIcon from '@mui/icons-material/Logout';
import { getExistingPushSubscription, deletePushSubscriptionOnServer } from '../../utils/pushNotifications';

interface LogoutProps {
    logout: () => void;
}

// How long logout waits for the push-unsubscribe cleanup before giving up
// on it and proceeding anyway -- see handleLogout().
const PUSH_CLEANUP_TIMEOUT_MS = 3000;

class Logout extends Component<LogoutProps> {
    constructor(props: LogoutProps) {
        super(props);

        this.handleLogout = this.handleLogout.bind(this);
    }

    handleLogout() {
        const cookies: Cookies = new Cookies();

        const accessToken : string|undefined = cookies.get('access_token');
        const refreshToken: string|undefined = cookies.get('refresh_token');
        const userId: number|undefined = cookies.get('user')?.['user_id'] ?? undefined;

        // A browser's push subscription is shared across whoever logs into it,
        // not tied to one account -- without this, the next person to log in
        // on this device would see the toggle as already "on" while pushes
        // kept going to the account that originally subscribed.
        //
        // The subscription is captured ONCE, right here, rather than looked
        // up again later -- a delayed/fresh lookup could return a *different*
        // subscription if a new account has already logged in (and
        // subscribed) on this device by the time a lagging cleanup gets
        // around to running, wrongly unsubscribing the new account instead
        // of the outgoing one. The captured object's own unsubscribe() is
        // called unconditionally, independently of the server-side delete
        // attempt below, so neither one's outcome gates the other.
        //
        // The server-side delete needs the still-valid auth cookies, so it
        // has to at least start before /logout (below) invalidates them --
        // but it's bounded by abortController, which both lets the outer
        // race give up waiting AND actually cancels the request itself if
        // it's still running, rather than leaving it to keep going (and
        // potentially retry) against cookies that may have since changed
        // (e.g. a new login on this same device).
        const abortController = new AbortController();
        const cleanupTimeout = new Promise<void>((resolve) => {
            setTimeout(() => {
                abortController.abort();
                resolve();
            }, PUSH_CLEANUP_TIMEOUT_MS);
        });

        const cleanup = (async () => {
            const subscription = await getExistingPushSubscription();
            if (!subscription) return;

            const endpoint = subscription.endpoint;
            await Promise.all([
                subscription.unsubscribe().catch(() => {}),
                deletePushSubscriptionOnServer(endpoint, abortController.signal).catch(() => {}),
            ]);
        })().catch(() => {});

        Promise.race([cleanup, cleanupTimeout])
            .finally(() => {
                fetch(
                    apiUrl + `/logout?user_id=${userId}`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            // No-op outside ngrok's free tier; skips its anti-abuse
                            // interstitial during real-device testing over a tunnel.
                            "ngrok-skip-browser-warning": "true",
                        },
                        body: JSON.stringify({
                            access_token: accessToken,
                            refresh_token: refreshToken,
                        }),
                    }
                ).finally(() => {
                    cookies.remove('access_token');
                    cookies.remove('refresh_token');
                    cookies.remove('user');

                    this.props.logout();
                });
            });
    }

    render() {
        return(
            <MenuItem data-testid='logout-button' onClick={this.handleLogout}>
                <ListItemIcon>
                    <LogoutIcon sx={{color:"#757575"}} fontSize="small" />
                </ListItemIcon>
                Log Out
            </MenuItem>
        )
    }
}

export default Logout;