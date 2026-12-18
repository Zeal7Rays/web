import {navigation} from './navigation.js?v=ed363d11fae37f35';
import {stickyHeader} from './accessibility.js?v=ed363d11fae37f35';
import {languageLinks} from './language.js?v=ed363d11fae37f35';

navigation();
stickyHeader();
languageLinks();
import './hero-slider.js?v=ed363d11fae37f35';
document.querySelectorAll('.quick').forEach(form=>form.hidden=false);
