const words={
 az:{
  'Диагностика Web Push':'Web Push diaqnostikası',
  'Войти через Google':'Google ilə daxil ol','Язык':'Dil','Регистрация по приглашению':'Dəvətlə qeydiyyat',
  'Для нового аккаунта откройте личную ссылку организатора. Если аккаунт уже есть, войдите ниже.':'Yeni hesab üçün təşkilatçının şəxsi dəvət linkini açın. Hesabınız varsa, aşağıdan daxil olun.',
  'Создать аккаунт RESTART':'RESTART hesabı yarat','Имя':'Ad','Фамилия':'Soyad','Пароль':'Şifrə','Повторите пароль':'Şifrəni təkrar yazın',
  'Зарегистрироваться':'Qeydiyyatdan keç','Вход в RESTART':'RESTART-a giriş','Войти':'Daxil ol',
  'Восстановить пароль':'Şifrəni bərpa et','Отправить письмо':'Məktubu göndər','Ввести код из письма':'Məktubdakı kodu daxil et',
  'Одноразовый код':'Birdəfəlik kod','Проверить код':'Kodu yoxla','Новый пароль':'Yeni şifrə','Выйти':'Çıx',
  'Сохранить и войти заново':'Saxla və yenidən daxil ol','Главная':'Ana səhifə','Программа':'Proqram','Мой путь':'Mənim yolum','Профиль':'Profil',
  'Уведомления':'Bildirişlər','Подключить или сохранить настройки':'Qoş və ya ayarları saxla','Отключить на этом устройстве':'Bu cihazda söndür',
  'Сообщения наставника':'Mentorun mesajları','Изменения программы':'Proqram dəyişiklikləri','Практики':'Praktikalar','Задания':'Tapşırıqlar','События':'Tədbirlər',
  'Открыть RESTART RETREAT':'RESTART RETREAT-ı aç','Подготовка к ретриту':'Retritə hazırlıq','Ретрит проходит':'Retrit davam edir','Ретрит завершён':'Retrit başa çatıb',
  'Открыть практики':'Praktikaları aç','Дневник':'Gündəlik','Письмо себе':'Özünə məktub',
  'Вход выполнен.':'Uğurla daxil oldunuz.','Вы вышли из аккаунта.':'Hesabdan çıxdınız.',
  'Проверьте имя, фамилию и согласие.':'Adı, soyadı və razılığı yoxlayın.',
  'Чтобы создать аккаунт, откройте личное приглашение.':'Hesab yaratmaq üçün şəxsi dəvəti açın.',
  'Email или пароль не совпадают. Проверьте, что используете данные регистрации. Если забыли пароль, нажмите «Восстановить пароль» и введите код из письма.':'E-poçt ünvanı və ya şifrə yanlışdır. Şifrəni unutmusunuzsa, «Şifrəni bərpa et» düyməsini basıb məktubdakı kodu daxil edin.'
 },
 en:{
  'Диагностика Web Push':'Web Push diagnostics',
  'Войти через Google':'Continue with Google','Язык':'Language','Регистрация по приглашению':'Invitation-only registration',
  'Для нового аккаунта откройте личную ссылку организатора. Если аккаунт уже есть, войдите ниже.':'Open your personal invitation to create an account. If you already have an account, sign in below.',
  'Создать аккаунт RESTART':'Create your RESTART account','Имя':'First name','Фамилия':'Last name','Пароль':'Password','Повторите пароль':'Repeat password',
  'Зарегистрироваться':'Create account','Вход в RESTART':'Sign in to RESTART','Войти':'Sign in',
  'Восстановить пароль':'Reset password','Отправить письмо':'Send email','Ввести код из письма':'Enter your email code',
  'Одноразовый код':'One-time code','Проверить код':'Verify code','Новый пароль':'New password','Выйти':'Sign out',
  'Сохранить и войти заново':'Save and sign in again','Главная':'Home','Программа':'Programme','Мой путь':'My journey','Профиль':'Profile',
  'Уведомления':'Notifications','Подключить или сохранить настройки':'Enable or save preferences','Отключить на этом устройстве':'Turn off on this device',
  'Сообщения наставника':'Mentor messages','Изменения программы':'Programme changes','Практики':'Practices','Задания':'Assignments','События':'Events',
  'Открыть RESTART RETREAT':'Open RESTART RETREAT','Подготовка к ретриту':'Getting ready','Ретрит проходит':'Retreat underway','Ретрит завершён':'Retreat completed',
  'Открыть практики':'Explore practices','Дневник':'Journal','Письмо себе':'Letter to myself',
  'Вход выполнен.':'Signed in.','Вы вышли из аккаунта.':'Signed out.','Проверьте имя, фамилию и согласие.':'Check your name and consent.',
  'Чтобы создать аккаунт, откройте личное приглашение.':'Open your personal invitation to create an account.',
  'Email или пароль не совпадают. Проверьте, что используете данные регистрации. Если забыли пароль, нажмите «Восстановить пароль» и введите код из письма.':'The email or password does not match. If you forgot your password, reset it and enter the code from your email.'
 }
};
export function participantLanguage(){
 const saved=localStorage.getItem('restart.participant.language');
 return ['ru','az','en'].includes(saved)?saved:'ru';
}
export const localize=(text,language)=>words[language]?.[text]??text;
export function translateParticipant(language){
 document.documentElement.lang=language;
 localStorage.setItem('restart.participant.language',language);
 for(const element of document.querySelectorAll('[data-language-copy]')){
  element.textContent=localize(element.dataset.languageCopy,language);
 }
}
