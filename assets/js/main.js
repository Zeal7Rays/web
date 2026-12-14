import {navigation} from './navigation.js';
import {stickyHeader} from './accessibility.js';
import {languageLinks} from './language.js';

navigation();
stickyHeader();
languageLinks();
import './hero-slider.js';
document.querySelectorAll('.quick').forEach(form=>form.hidden=false);
