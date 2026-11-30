import React from 'react';
import ReactDOM from 'react-dom/client';
import App, { selectAccount } from './App';
import type { User } from './auth';
import './atelier.css';
import './workspace.css';
import './notifications.css';
import './auth.css';
import './forest-interface.css';

export function mountJournal(root: HTMLElement, account: User) {
  selectAccount(account);
  ReactDOM.createRoot(root).render(<React.StrictMode><App account={account} /></React.StrictMode>);
}
