'use strict';
// Presentation only. No changes to license, records or backup storage.
function pro33Brand(){const el=$('brandInitials');const useIcon=!prefs.logo&&prefs.business==='XG Digital';el.classList.toggle('pro33-default',useIcon);if(useIcon)el.setAttribute('aria-label','MiSuscripción PRO');else el.removeAttribute('aria-label')}
function pro33Layout(mobile){$('pro33Details').open=!mobile}
function pro33SupportMessage(){return 'Hola, XG Digital. Necesito soporte de MiSuscripción PRO V3.3.\nModelo de dispositivo: \nDescripción del problema: \nGracias.'}
async function pro33Support(){if(locked23)return;const msg=pro33SupportMessage();try{const share=window.Capacitor?.Plugins?.Share;if(share){await share.share({title:'Soporte MiSuscripción PRO',text:msg,dialogTitle:'Elige WhatsApp y el contacto de XG Digital'});return}}catch(e){}try{await navigator.clipboard.writeText(msg);toast('Solicitud copiada. Pégala en WhatsApp y completa los datos.')}catch(e){const field=$('pro33SupportText');field.hidden=false;field.value=msg;field.focus();field.select()}}
function pro33Install(){const media=window.matchMedia('(max-width:600px)');pro33Layout(media.matches);media.addEventListener('change',e=>pro33Layout(e.matches));const original=applyPrefs;applyPrefs=function(...args){const result=original(...args);pro33Brand();return result};pro33Brand();$('pro33Support').onclick=pro33Support}
if(typeof document!=='undefined')pro33Install();
