(function () {
  'use strict';

  const ONBOARDING_SLIDES = [
    { title: 'Your coaching kickoff', lead: 'We’ll agree your first week, then open the app together.' },
    { title: 'What are we working towards?', items: [
      ['Your goal', 'What would you like to change, and why does it matter?'],
      ['First milestone', 'What will we measure, and when will we review it?'],
      ['Your schedule', 'What work, travel or time constraints should we plan around?']
    ] },
    { title: 'Training that fits your week', items: [
      ['Normal week', 'Agree which days you’ll train, where and for how long.'],
      ['Busy week', 'Agree a shorter session or an option you can do at home.']
    ] },
    { title: 'Your nutrition setup', items: [
      ['How you eat', 'Choose flexible portions and swaps or a structured meal plan.'],
      ['What you log', 'Choose a weekly recap, selected targets or exact macros.']
    ] },
    { title: 'Your coaching schedule', items: [
      ['Every week', 'Send an app check-in for a personalised 5–10 minute Loom.'],
      ['After week one', 'First 20–30 minute Zoom, then every two weeks.'],
      ['Between check-ins', 'Message me when a question comes up or your schedule changes.']
    ] },
    { title: 'Your first week', items: [
      ['Training', 'Agree the first workout and a backup.'],
      ['Nutrition and tracking', 'Choose one food action and what to log.'],
      ['Dates', 'Confirm the app check-in deadline and first Zoom in your time zone.']
    ] },
    { title: 'Let’s open your app', lead: 'We’ll go through Home, Training, Nutrition and Check-ins together.' }
  ];

  function openCoachOnboardingPresentation(client, trigger) {
    const coachId = state.user?.id;
    function canPresent() {
      return state.role === 'coach' && state.user?.id === coachId && state.client?.id === client.id
        && trigger.isConnected && !$('#coachApp').classList.contains('hidden');
    }
    if (!canPresent() || $('#coachOnboardingPresentation')) return;
    const dialog = document.createElement('dialog');
    dialog.id = 'coachOnboardingPresentation';
    dialog.className = 'onboarding-presentation';
    dialog.setAttribute('aria-labelledby', 'onboardingSlideTitle');
    dialog.innerHTML = `<header class="onboarding-presentation-bar">
      <strong>THE LEGAL EDGE</strong>
      <button class="btn ghost small" type="button" data-presentation-close>Close</button>
      </header><section class="onboarding-slide" aria-live="polite">
      <h2 id="onboardingSlideTitle"></h2><div data-presentation-content></div>
      </section><footer class="onboarding-presentation-bar">
      <button class="btn ghost small" type="button" data-presentation-back>Back</button>
      <span data-presentation-count></span>
      <button class="btn primary small" type="button" data-presentation-next>Next</button>
      </footer>`;
    const content = dialog.querySelector('[data-presentation-content]');
    const back = dialog.querySelector('[data-presentation-back]');
    const next = dialog.querySelector('[data-presentation-next]');
    let index = 0;
    function renderSlide() {
      const slide = ONBOARDING_SLIDES[index];
      dialog.querySelector('#onboardingSlideTitle').textContent = slide.title;
      content.replaceChildren();
      if (slide.lead) {
        const lead = document.createElement('p');
        lead.textContent = slide.lead;
        content.append(lead);
      }
      for (const [heading, text] of slide.items || []) {
        const row = document.createElement('div');
        const label = document.createElement('h3');
        const body = document.createElement('p');
        label.textContent = heading;
        body.textContent = text;
        row.append(label, body);
        content.append(row);
      }
      back.disabled = index === 0;
      next.textContent = index === ONBOARDING_SLIDES.length - 1 ? 'Open client view' : 'Next';
      dialog.querySelector('[data-presentation-count]').textContent = `${index + 1} of ${ONBOARDING_SLIDES.length}`;
    }
    function advance() {
      if (!canPresent()) return dialog.close();
      if (index < ONBOARDING_SLIDES.length - 1) {
        index++;
        renderSlide();
        return;
      }
      dialog.close();
      $('#viewAsClient')?.click();
    }
    function previous() {
      if (index > 0) {
        index--;
        renderSlide();
      }
    }
    dialog.querySelector('[data-presentation-close]').onclick = () => dialog.close();
    back.onclick = previous;
    next.onclick = advance;
    dialog.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        previous();
      }
      if (event.key === 'ArrowRight' && index < ONBOARDING_SLIDES.length - 1) {
        event.preventDefault();
        advance();
      }
    });
    dialog.addEventListener('close', () => {
      dialog.remove();
      if (canPresent()) trigger.focus();
    }, { once: true });
    renderSlide();
    document.body.append(dialog);
    dialog.showModal();
    next.focus();
  }

  const renderWorkspace = renderClientWorkspace;
  renderClientWorkspace = function () {
    const result = renderWorkspace();
    if (state.role !== 'coach' || !state.client) return result;
    const clientPreview = $('#coachMain')?.querySelector('#viewAsClient');
    if (!clientPreview || $('#presentOnboarding')) return result;
    const button = document.createElement('button');
    button.id = 'presentOnboarding';
    button.className = 'btn ghost small';
    button.type = 'button';
    button.textContent = 'Present onboarding';
    const client = state.client;
    button.onclick = () => openCoachOnboardingPresentation(client, button);
    clientPreview.before(button);
    return result;
  };

  const showScreen = show;
  show = function (selector) {
    const presentation = $('#coachOnboardingPresentation');
    if (selector !== '#coachApp' && presentation?.open) presentation.close();
    showScreen(selector);
  };
})();
