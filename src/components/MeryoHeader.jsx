import {useRef} from 'react';
import MeryoLogo from './MeryoLogo';
import {NotificationBell} from './NotificationAccess';
const isNativeApp=false;
import './MeryoHeader.css';

export function MeryoThemeToggle({mode='dark',onToggle,className='meryo-theme-toggle',native=false}) {
  const nextMode=mode==='dark'?'claro':'oscuro';
  const pointer=useRef(null),suppressClick=useRef(false);
  const moveStart=event=>{if(!native||event.button!==0)return;const rect=event.currentTarget.getBoundingClientRect();pointer.current={id:event.pointerId,start:event.clientX,mid:rect.left+rect.width/2,moved:false};event.currentTarget.setPointerCapture?.(event.pointerId);};
  const moveEnd=event=>{const drag=pointer.current;if(!drag||drag.id!==event.pointerId)return;pointer.current=null;if(Math.abs(event.clientX-drag.start)<8)return;drag.moved=true;suppressClick.current=true;const target=event.clientX>=drag.mid?'dark':'light';if(target!==mode)onToggle?.();window.setTimeout(()=>{suppressClick.current=false;},0);};
  return <button type="button" className={className} onClick={()=>{if(suppressClick.current){suppressClick.current=false;return;}onToggle?.();}} onPointerDown={native?moveStart:undefined} onPointerUp={native?moveEnd:undefined} onPointerCancel={native?()=>{pointer.current=null;}:undefined} role={native?'switch':undefined} aria-checked={native?mode==='dark':undefined} aria-label={native?`Tema ${mode==='dark'?'oscuro':'claro'}`:`Activar modo ${nextMode}`} title={`Activar modo ${nextMode}`}>
    {native?<span className={`meryo-theme-switch${mode==='dark'?' is-dark':''}`} aria-hidden="true">
      <svg className="meryo-theme-switch-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3.5"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg>
      <svg className="meryo-theme-switch-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M20.5 13.2A8.8 8.8 0 0 1 10.8 3.5 8.8 8.8 0 1 0 20.5 13.2Z"/></svg>
      <span className="meryo-theme-switch-thumb" aria-hidden="true"/>
    </span>:mode==='dark'
      ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg>
      : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.9 13A8.7 8.7 0 0 1 11 3.1 8.8 8.8 0 1 0 20.9 13Z"/><path d="M16.5 3.5v4m-2-2h4"/></svg>}
  </button>;
}

export default function MeryoHeader({
  variant = 'dark', cover = false, brandRef, onLogoError, onHome,
  onProfessional, onAccount, onNotifications, signedIn = false, loading = false,
  themeMode='dark', onToggleTheme,
}) {
  return (
    <header className={cover ? 'meryo-site-header meryo-site-header--cover' : 'meryo-site-header meryo-site-header--catalog'}>
      <nav className="meryo-header-row" aria-label="Cabecera de MERYO">
        <button type="button" ref={brandRef} className="meryo-header-brand" onClick={onHome} aria-label="MERYO, inicio">
          <MeryoLogo variant={variant} className="meryo-header-logo" onError={onLogoError} />
        </button>
        <button type="button" className="meryo-header-professional" onClick={onProfessional} disabled={loading}>Soy profesional</button>
        {!cover&&<MeryoThemeToggle mode={themeMode} onToggle={onToggleTheme} native={isNativeApp}/>}
        <button type="button" className="meryo-header-account" onClick={onAccount} disabled={loading}>{signedIn ? 'Mi cuenta' : 'Ingresar'}</button>
        <NotificationBell onOpen={onNotifications} />
      </nav>
    </header>
  );
}
