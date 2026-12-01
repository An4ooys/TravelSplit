import alpinePhoto from '../travelsplit/dist/assets/mountains.jpg';
import coastalPhoto from '../travelsplit/dist/assets/italy.jpg';
import './landing-features.css';

function RoutePreview() {
  return <div className="landing-scene landing-scene-route">
    <svg viewBox="0 0 420 250" fill="none">
      <path d="M0 180L73 111l42 19 88-90 46 55 38-28 73 60 60-36v159H0Z" fill="#243f33" />
      <path d="M0 204l76-53 39 15 79-47 60 24 74-44 92 44v107H0Z" fill="#2f5141" />
      <path d="M28 193C82 199 119 100 175 132S220 157 263 108S315 66 367 63" stroke="#a9d8b2" strokeWidth="2" strokeDasharray="4 7" strokeLinecap="round" />
      <circle cx="28" cy="193" r="5" fill="#a9d8b2" /><circle cx="367" cy="63" r="6" fill="#ebc68a" />
      <g className="landing-scene-car">
        <rect x="-19" y="-19" width="38" height="38" rx="13" fill="#dbb87f" />
        <path d="M-11 0l3-6H6l4 6v6h-21V0Zm0 0h21" stroke="#243329" strokeWidth="2" strokeLinejoin="round" />
        <path d="M-8 6v2m15-2v2" stroke="#243329" strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
    <span className="landing-scene-label">День 1 · Дорога к озеру</span>
  </div>;
}

function TicketPreview() {
  return <div className="landing-scene landing-scene-ticket">
    <svg viewBox="0 0 420 250" fill="none">
      <path d="M37 134C102 125 202 63 361 39" stroke="#ecc78e" strokeWidth="2" strokeDasharray="4 7" strokeLinecap="round" />
      <g className="landing-scene-plane">
        <path d="M15-3 2-1-8-12l-4 1 5 12-10 3-4-4-3 1 2 7 6 3 13-4 10 8 4-1-5-9 10-3c4-2 3-5-1-5Z" fill="#f3d59f" />
      </g>
    </svg>
    <div className="landing-ticket-slip">
      <span>Электронный билет · TS 204</span>
      <strong>09:20 <i>→</i> 11:10</strong>
      <small>Москва <i>Казань</i></small>
    </div>
  </div>;
}

function ExpensesPreview() {
  return <div className="landing-scene landing-scene-expenses">
    <div className="landing-receipt">
      <strong>Чек</strong><span>Транспорт</span><span>Проживание</span><span>Еда</span>
    </div>
    <div className="landing-budget">
      <span>Бюджет поездки</span><strong>12 400 ₽</strong>
      <div className="landing-budget-bar"><i /></div><small>из 24 000 ₽</small>
    </div>
  </div>;
}

function InvitePreview() {
  return <div className="landing-mini-art landing-invite-art">
    <span className="landing-invite-person">М</span>
    <span>@maria</span>
    <strong className="landing-invite-tag">Приглашение отправлено</strong>
  </div>;
}

function ReminderPreview() {
  return <div className="landing-mini-art landing-reminder-art">
    <svg className="landing-reminder-bell" viewBox="0 0 32 32" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <path d="M7 22h18c-2-2-2-4-2-8a7 7 0 0 0-14 0c0 4 0 6-2 8Zm6 4a3 3 0 0 0 6 0" />
    </svg>
    <div className="landing-reminder-preview"><strong>Заселение</strong><span>Сегодня, 15:00</span></div>
  </div>;
}

function AlbumPreview() {
  return <div className="landing-mini-art landing-album-art">
    <img src={coastalPhoto} alt="" loading="lazy" decoding="async" />
    <img src={alpinePhoto} alt="" loading="lazy" decoding="async" />
  </div>;
}

const mainFeatures = [
  { title: 'Маршрут по дням', text: 'Распределите остановки по дням и добавьте свои точки на карту.', Preview: RoutePreview },
  { title: 'Билеты и брони', text: 'Сохраните пересадки, места в поезде и ссылки на отели в одной поездке.', Preview: TicketPreview },
  { title: 'Общие расходы', text: 'Записывайте, кто за что заплатил, и следите за бюджетом поездки.', Preview: ExpensesPreview },
];

const teamFeatures = [
  { title: 'Приглашения', text: 'Добавляйте друзей в поездку по имени пользователя.', Preview: InvitePreview },
  { title: 'Напоминания', text: 'Напоминайте о выезде, заселении или следующей остановке.', Preview: ReminderPreview },
  { title: 'Общий фотоальбом', text: 'Собирайте фотографии участников по папкам поездки.', Preview: AlbumPreview },
];

export default function LandingFeatures() {
  return <>
    <section id="features" className="auth-features auth-landing-wrap" aria-labelledby="features-title">
      <h2 id="features-title" data-landing-reveal>Всё для общей поездки</h2>
      <div className="landing-feature-list">
        {mainFeatures.map(({ title, text, Preview }) => <article className="landing-feature" key={title}>
          <div className="landing-feature-text" data-landing-reveal><h3>{title}</h3><p>{text}</p></div>
          <div className="landing-feature-art" aria-hidden="true"><Preview /></div>
        </article>)}
      </div>
    </section>
    <section className="auth-collaboration auth-landing-wrap" aria-labelledby="collaboration-title">
      <h2 id="collaboration-title" data-landing-reveal>Организуйте поездку вместе</h2>
      <div className="landing-team-grid">
        {teamFeatures.map(({ title, text, Preview }) => <article className="landing-team-feature" key={title}>
          <div aria-hidden="true"><Preview /></div>
          <div data-landing-reveal><h3>{title}</h3><p>{text}</p></div>
        </article>)}
      </div>
    </section>
  </>;
}
