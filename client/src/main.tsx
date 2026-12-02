import { createRoot } from 'react-dom/client';
import { Home } from './Home';
import { Board } from './Board';
import './styles.css';

const id = location.pathname.replace(/^\/+|\/+$/g, '');
createRoot(document.getElementById('root')!).render(id && /^[A-Za-z0-9_-]{10,40}$/.test(id) ? <Board retroId={id} /> : <Home />);
