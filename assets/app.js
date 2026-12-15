'use strict';
(() => {
  const $ = (q, root = document) => root.querySelector(q);
  const $$ = (q, root = document) => [...root.querySelectorAll(q)];
  const page = document.body.dataset.page;
  const chapterIds = $$('[data-chapter]').map(a => a.dataset.chapter);
  const storageKey = 'simpleperf-notes-completed-v1';
  const load = () => { try { const v = JSON.parse(localStorage.getItem(storageKey) || '[]'); return Array.isArray(v) ? v.filter(id => chapterIds.includes(id)) : []; } catch { return []; } };
  let completed = new Set(load());
  const save = () => { try { localStorage.setItem(storageKey, JSON.stringify([...completed])); } catch { /* Reading remains available without storage. */ } };
  function renderProgress() {
    $('#progress-text').textContent = `${completed.size} / ${chapterIds.length}개 장 읽음`;
    $('#progress-bar').style.width = `${completed.size / chapterIds.length * 100}%`;
    $$('[data-chapter]').forEach((a, n) => {
      const done = completed.has(a.dataset.chapter);
      a.classList.toggle('done', done);
      $('.num', a).textContent = done ? '✓' : String(n).padStart(2, '0');
      a.setAttribute('aria-label', `${String(n).padStart(2, '0')} ${a.querySelector('span:last-child').textContent}${done ? ', 읽음' : ''}`);
    });
    const done = completed.has(page);
    $('#mark-complete').textContent = done ? '읽음 표시됨 ✓' : '이 장 읽음 표시';
    $('#mark-complete').setAttribute('aria-pressed', String(done));
  }
  $('#mark-complete').addEventListener('click', () => { completed.has(page) ? completed.delete(page) : completed.add(page); save(); renderProgress(); });
  renderProgress();
  window.addEventListener('storage', e => { if (e.key === storageKey) { completed = new Set(load()); renderProgress(); } });
  function readingProgress() {
    const max = document.documentElement.scrollHeight - innerHeight;
    $('#reading-progress').style.width = `${max > 0 ? Math.min(100, scrollY / max * 100) : 0}%`;
  }
  window.addEventListener('scroll', readingProgress, { passive: true });
  window.addEventListener('resize', readingProgress); readingProgress();
  const sidebar = $('#sidebar'), shade = $('#mobile-shade'), menu = $('#menu-toggle'), workspace = $('.workspace');
  const mobile = matchMedia('(max-width: 900px)');
  function menuState(open, restore = true) {
    const isOpen = mobile.matches && open;
    sidebar.classList.toggle('open', isOpen); shade.classList.toggle('open', isOpen);
    menu.setAttribute('aria-expanded', String(isOpen));
    sidebar.inert = mobile.matches && !isOpen; workspace.inert = isOpen;
    document.body.style.overflow = isOpen ? 'hidden' : '';
    if (isOpen) $('.brand', sidebar).focus(); else if (restore && mobile.matches) menu.focus();
  }
  menu.addEventListener('click', () => menuState(!sidebar.classList.contains('open')));
  shade.addEventListener('click', () => menuState(false));
  mobile.addEventListener('change', () => menuState(false, false));
  menuState(false, false);
  sidebar.addEventListener('keydown', e => {
    if (e.key !== 'Tab' || !mobile.matches || !sidebar.classList.contains('open')) return;
    const focusables = $$('a,button', sidebar), first = focusables[0], last = focusables.at(-1);
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  const dialog = $('#search-dialog'), input = $('#search-input'), results = $('#search-results');
  const index = window.SIMPLEPERF_SEARCH_INDEX || [];
  function openSearch() { if (sidebar.classList.contains('open')) menuState(false, false); if (!dialog.open) dialog.showModal(); input.focus(); }
  $('.search-open').addEventListener('click', openSearch);
  $('.search-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) { const r = dialog.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close(); } });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && sidebar.classList.contains('open')) menuState(false);
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !document.activeElement.isContentEditable) { e.preventDefault(); openSearch(); }
  });
  input.addEventListener('input', () => {
    const q = input.value.trim().toLocaleLowerCase(); results.replaceChildren();
    const help = text => { const p = document.createElement('p'); p.textContent = text; results.append(p); };
    if (!q) { help('제목·본문·코드에서 검색합니다. / 키로 열고 Esc로 닫습니다.'); return; }
    const words = q.split(/\s+/);
    const matches = index.filter(p => words.every(w => `${p.title} ${p.desc} ${p.text}`.toLocaleLowerCase().includes(w))).sort((a,b) => Number(b.title.toLocaleLowerCase().includes(q)) - Number(a.title.toLocaleLowerCase().includes(q)));
    help(`${matches.length}개 장을 찾았습니다.`);
    for (const p of matches) {
      const a = document.createElement('a'), title = document.createElement('strong'), desc = document.createElement('p');
      a.href = p.url; title.textContent = p.title;
      const pos = p.text.toLocaleLowerCase().indexOf(words[0]);
      desc.textContent = pos >= 0 ? `${pos > 30 ? '…' : ''}${p.text.slice(Math.max(0,pos-30),Math.max(0,pos-30)+135)}…` : p.desc;
      a.append(title, desc); results.append(a);
    }
  });
  $$('.copy').forEach(button => button.addEventListener('click', async () => {
    const text = $('code', button.closest('.codebox')).textContent;
    try {
      if (!navigator.clipboard || !window.isSecureContext) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(text); button.textContent = '복사됨 ✓';
      setTimeout(() => { button.textContent = '복사'; }, 1700);
    } catch {
      const range = document.createRange(); range.selectNodeContents($('code', button.closest('.codebox')));
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range); button.textContent = '선택됨 · 직접 복사';
    }
  }));
  $$('.quiz').forEach(quiz => {
    const correct = Number(quiz.dataset.answer), buttons = $$('.quiz-options button', quiz), feedback = $('.quiz-feedback', quiz);
    buttons.forEach(button => button.addEventListener('click', () => {
      buttons.forEach(b => { b.classList.remove('correct','wrong'); b.setAttribute('aria-pressed','false'); });
      const hit = Number(button.dataset.option) === correct;
      button.classList.add(hit ? 'correct' : 'wrong'); button.setAttribute('aria-pressed','true');
      feedback.textContent = `${hit ? '맞습니다.' : '다시 생각해 보세요.'} ${quiz.dataset.explain}`;
    }));
  });
  $('#sidebar-close').addEventListener('click', () => menuState(false));
  if ($('#sample-strip')) {
    const execution = [...Array(8).fill('decode'), ...Array(2).fill('parse'), ...Array(10).fill('render'), ...Array(4).fill('decode')];
    const colors = { decode: '#246b5e', parse: '#b25b32', render: '#2e6388' };
    function renderSamples() {
      const stride = Number($('#sample-stride').value);
      [...$('#sample-phase').options].forEach(o => { o.disabled = Number(o.value) >= stride; });
      if (Number($('#sample-phase').value) >= stride) $('#sample-phase').value = '0';
      const phase = Number($('#sample-phase').value), counts = {decode:0,parse:0,render:0};
      const cells = execution.map((name,i) => {
        const selected = i >= phase && (i-phase)%stride === 0;
        if (selected) counts[name]++;
        const cell = document.createElement('span');
        cell.className = `sample-cell${selected ? ' sampled' : ''}`; cell.style.setProperty('--cell', colors[name]);
        cell.textContent = name[0].toUpperCase(); cell.title = `${i}칸 · ${name}${selected ? ' · 관측됨' : ''}`;
        cell.setAttribute('aria-label', cell.title); return cell;
      });
      $('#sample-strip').replaceChildren(...cells);
      const total = Object.values(counts).reduce((a,b) => a+b,0);
      const bars = Object.entries(counts).map(([name,n]) => {
        const row = document.createElement('div'); row.className='bar-row';
        const label=document.createElement('span'),track=document.createElement('div'),fill=document.createElement('div'),value=document.createElement('span');
        label.textContent=name; track.className='bar-track';fill.className='bar-fill';fill.style.width=`${n/total*100}%`;fill.style.background=colors[name];track.append(fill);value.textContent=`${n}개`;row.append(label,track,value);return row;
      });
      $('#sample-bars').replaceChildren(...bars);
      $('#sample-summary').textContent = `${total}개 표본 · decode ${counts.decode}, parse ${counts.parse}, render ${counts.render}. 전체 24칸의 구성은 decode 12, parse 2, render 10입니다.${counts.parse === 0 ? ' 이번 표본에는 parse가 한 번도 잡히지 않았습니다.' : ''}`;
    }
    $('#sample-stride').addEventListener('change', renderSamples); $('#sample-phase').addEventListener('change', renderSamples); renderSamples();
  }
  if ($('#pipeline')) {
    const steps = [
      ['설정: 커널에 요청하기','대상과 이벤트, 주기를 정하고 perf_event_open으로 관측을 요청합니다. 커널이 권한과 지원 여부를 확인합니다.'],
      ['카운트: 이벤트가 발생하는 동안','하드웨어 이벤트는 PMU, 시간 이벤트는 커널의 소프트웨어 계측 경로 등을 통해 집계합니다. 관측 대상이 실행되는 범위가 중요합니다.'],
      ['샘플: 실행 위치를 남기기','샘플링 조건에 따라 커널이 IP·PID/TID·시각·period와 요청한 스택 정보를 버퍼에 기록합니다. 전체 함수 호출을 하나씩 로깅하는 것은 아닙니다.'],
      ['처리: 주소와 호출 경로를 정리하기','simpleperf가 커널 버퍼를 소비합니다. DWARF 방식에서는 스택을 해석하고 필요한 메타데이터와 함께 perf.data에 저장합니다. 처리량 부족은 유실을 만들 수 있습니다.'],
      ['분석: 같은 의미의 표본끼리 모으기','호스트에서 맞는 바이너리·심볼을 사용해 함수·스레드·호출 경로별 이벤트 비중을 계산합니다. 뷰어의 분모와 축 의미를 확인합니다.']
    ]; let current=0;
    const render=n=>{
      current=n; $$('#pipeline button').forEach((b,i)=>{b.classList.toggle('active',i===n);b.setAttribute('aria-pressed',String(i===n));});
      const strong=document.createElement('strong');strong.textContent=steps[n][0];$('#pipeline-description').replaceChildren(strong,document.createTextNode(steps[n][1]));
      $('#pipeline-next').textContent=n===4?'처음 단계로':'다음 단계 보기';
    };
    $$('#pipeline button').forEach(b=>b.addEventListener('click',()=>render(Number(b.dataset.step))));$('#pipeline-next').addEventListener('click',()=>render((current+1)%5));
  }
  if ($('#ipc-instructions')) {
    const render=()=>{
      const instructions=Number($('#ipc-instructions').value),cycles=Number($('#ipc-cycles').value);
      const valid=$('#ipc-instructions').validity.valid && $('#ipc-cycles').validity.valid && instructions>0 && cycles>0;
      if(!valid){$('#ipc-result').textContent='1~10,000 범위의 값을 입력하세요.';$('#ipc-formula').textContent='두 값 모두 같은 관측 구간의 양수 카운터를 사용합니다.';return;}
      const ipc=instructions/cycles,small=document.createElement('small');small.textContent='instructions / cycle';
      $('#ipc-result').replaceChildren(document.createTextNode(`${ipc.toFixed(2)} `),small);
      $('#ipc-formula').textContent=`${(instructions*1e6).toLocaleString()} / ${(cycles*1e6).toLocaleString()} = ${ipc.toFixed(2)}`;
    };$('#ipc-instructions').addEventListener('input',render);$('#ipc-cycles').addEventListener('input',render);render();
  }
  if ($('#build-command')) {
    const render=()=>{
      const target=$('#build-target').value,event=$('#build-event').value,freq=$('#build-freq').value,duration=$('#build-duration').value,stack=$('#build-stack').value;
      const selection=target==='app'?'-p com.example.app':'--pid 1234';
      const graph=stack==='dwarf'?' -g':stack==='fp'?' --call-graph fp':'';
      $('#build-command').textContent=`python3 app_profiler.py ${selection} -r "-e ${event} -f ${freq}${graph} --duration ${duration}" -o session.data`;
      const notes=[target==='app'?'패키지 이름을 실제 앱으로 바꾸고 debuggable/profileable 조건을 확인하세요.':'1234를 실제 PID로 바꾸세요. 네이티브 프로세스 접근 권한이 필요합니다.'];
      notes.push(event==='cpu-cycles:u'?'PMU의 사용자 공간 사이클 기준입니다. 이벤트 지원을 확인하세요.':'사용자 공간 CPU 실행 시간 기준입니다.');
      if(stack==='fp') notes.push('FP 체인을 보존한 빌드인지 확인하세요. Java/ART 스택에는 제약이 있습니다.');
      if(stack==='none') notes.push('상위 호출 스택은 기록하지 않습니다.');
      notes.push(`한 스레드가 기간 내내 실행된다는 단순 가정의 목표 표본 수는 약 ${(Number(freq)*Number(duration)).toLocaleString()}개입니다. 실제 총수 보장은 아닙니다.`);
      $('#build-note').textContent=notes.join(' ');
    };$$('.builder-fields select').forEach(el=>el.addEventListener('change',render));render();
  }
  if ($('#symbol-case')) {
    const cases={
      ok:['decodeBlock() 이름과 상위 호출 경로를 확인','주소·매핑·해당 빌드의 심볼 및 unwind 정보를 함께 사용합니다.'],
      missing:['[unknown] 또는 libimage.so+0x1420으로 보일 수 있습니다','함수 이름을 찾을 심볼 정보가 부족합니다. 해당 빌드의 unstripped 바이너리를 binary_cache에 준비합니다.'],
      mismatch:['다른 build ID: B82…91 · 올바른 대응이 아닙니다','이름이 같은 라이브러리라도 코드 배치가 다를 수 있습니다. 수집 때의 A17…64에 맞는 바이너리를 준비해야 합니다.'],
      unwind:['현재 함수는 보여도 상위 경로는 끊길 수 있습니다','이름 해석과 호출 경로 복원은 별개입니다. FP 체인, 수집 당시의 unwind 정보, 잘린 스택 등을 확인하고 필요하면 재수집합니다.']
    };
    const render=()=>{const [title,body]=cases[$('#symbol-case').value],strong=document.createElement('strong');strong.textContent=title;$('#symbol-result').replaceChildren(strong,document.createTextNode(body));};
    $('#symbol-case').addEventListener('change',render);render();
  }
  if ($('#flame-detail')) {
    const frames={main:[0,100,'processFrame을 통해 하위 비용을 포함합니다. Children 전체를 다른 행과 합산하지 않습니다.'],processFrame:[20,100,'자기 실행 20%에 decode 60%, render 20%가 포함됩니다.'],decode:[60,60,'이 모형에서는 하위 호출이 없는 leaf입니다. 자기 실행과 누적 비중이 같습니다.'],render:[20,20,'이 모형에서는 하위 호출이 없는 leaf입니다. decode와의 가로 순서는 실제 실행 순서가 아닙니다.']};
    $$('[data-frame]').forEach(b=>b.addEventListener('click',()=>{
      $$('[data-frame]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
      const [self,total,body]=frames[b.dataset.frame],strong=document.createElement('strong');strong.textContent=`${b.dataset.frame} · Self ${self}% / Children ${total}%`;
      $('#flame-detail').replaceChildren(strong,document.createTextNode(body));
    }));
  }
  if ($('#sample-field-data')) {
    const fields = JSON.parse($('#sample-field-data').textContent);
    $$('[data-sample-field]').forEach(button => button.addEventListener('click', () => {
      $$('[data-sample-field]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      const [title, body] = fields[button.dataset.sampleField];
      const strong = document.createElement('strong'); strong.textContent = title;
      $('#sample-field-detail').replaceChildren(strong, document.createTextNode(body));
    }));
  }
  if ($('#ring-slots')) {
    const capacity = 8;
    let head = 3, tail = 0, rejected = 0;
    const render = () => {
      const active = new Map();
      for (let n = tail; n < head; n++) active.set(n % capacity, n + 1);
      const slots = Array.from({ length: capacity }, (_, i) => {
        const slot = document.createElement('div'), label = document.createElement('b');
        slot.className = `ring-slot${active.has(i) ? ' filled' : ''}`;
        label.textContent = active.has(i) ? `R${active.get(i)}` : '·';
        const position = document.createElement('span'); position.textContent = `위치 ${i}`;
        const state = document.createElement('span'); state.textContent = active.has(i) ? '읽기 전' : '빈 칸';
        slot.append(position, label, state);
        slot.setAttribute('aria-label', `물리 위치 ${i}, ${active.has(i) ? `레코드 ${active.get(i)}, 아직 읽지 않음` : '빈 칸'}`);
        return slot;
      });
      $('#ring-slots').replaceChildren(...slots);
      const full = head - tail === capacity;
      $('#ring-state').textContent = `head=${head}, tail=${tail} · 읽지 않은 레코드 ${head-tail}개 · 공간 부족으로 거절된 쓰기 ${rejected}개.${full ? ' 버퍼가 가득 찼습니다. 읽지 않고 쓰기를 누르면 거절됩니다.' : ''}`;
      $('#ring-read').disabled = head === tail;
    };
    $('#ring-write').addEventListener('click', () => { if (head-tail === capacity) rejected++; else head++; render(); });
    $('#ring-read').addEventListener('click', () => { tail = Math.min(head, tail + 2); render(); });
    $('#ring-reset').addEventListener('click', () => { head=3; tail=0; rejected=0; render(); });
    render();
  }
  if ($('#sampling-rate')) {
    const render=()=>{
      const rate=Number($('#sampling-rate').value),active=Number($('#sampling-active').value);
      const targetFrequency=4,eventPeriod=1000000;
      const freqSamples=targetFrequency*active,periodSamples=rate*active/eventPeriod;
      const man=n=>`${(n/10000).toLocaleString('ko-KR')}만`;
      const dots=(id,count,label)=>{
        const group=$(id); group.replaceChildren(...Array.from({length:count},()=>{const dot=document.createElement('i');dot.setAttribute('aria-hidden','true');return dot;}));
        group.setAttribute('aria-label',`${label} 모형의 추정 샘플 ${count}개`);
      };
      $('#sampling-f-math').textContent=`4 × CPU 실행 ${active}초 ≈ ${freqSamples}개`;
      $('#sampling-f-period').textContent=`목표에 맞춘 이벤트 간격 ≈ ${man(rate/targetFrequency)} 명령어`;
      $('#sampling-c-math').textContent=`${man(rate)} × ${active}초 ÷ 100만 ≈ ${periodSamples}개`;
      dots('#sampling-f-dots',freqSamples,'-f'); dots('#sampling-c-dots',periodSamples,'-c');
      $('#sampling-result').textContent=`선택한 1초 중 CPU 실행 ${active}초 · 총 ${man(rate*active)} 명령어. 이상적 추정: -f 4는 ${freqSamples}개, -c 1000000은 ${periodSamples}개. 실제 측정값이나 보장된 샘플 수가 아닙니다.`;
    };
    $('#sampling-rate').addEventListener('change',render);$('#sampling-active').addEventListener('change',render);render();
  }
})();
