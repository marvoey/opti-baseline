/** The project's GitHub repository: the page readers can open, and the address `git clone` uses. */
export const REPO_URL = 'https://github.com/marvoey/opti-baseline';
export const REPO_CLONE_URL = `${REPO_URL}.git`;

/**
 * The Demo Manager's repository (opti-baseline-mgr): downloaded in Step 7. It must stay public, because the guide's
 * readers clone it without a GitHub login. The manager itself clones REPO_URL into a folder called MGR_BASE_FOLDER.
 */
export const MGR_REPO_URL = 'https://github.com/marvoey/opti-baseline-mgr';
export const MGR_REPO_CLONE_URL = `${MGR_REPO_URL}.git`;
export const MGR_FOLDER = 'opti-baseline-mgr';
/** Where the manager expects the clean opti-baseline clone: next to it, in the container folder. */
export const MGR_BASE_FOLDER = '000-base-code';

/** Optimizely's Site Accelerator repository, mentioned in manual step M1 for readers who already know it. */
export const SITE_ACCELERATOR_URL = 'https://github.com/optimizely/sa-demos';
