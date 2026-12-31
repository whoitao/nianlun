import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { routes } from '../router.tsx';

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

function metaContent(attr: 'name' | 'property', key: string): string | null {
  return document.head.querySelector(`meta[${attr}="${key}"]`)?.getAttribute('content') ?? null;
}

describe('首页搜索', () => {
  it('输入「崇祯五年」回车跳转到对应年份并定位纪年', () => {
    const router = renderAt('/search');
    const input = screen.getByLabelText('搜索公元年份或历史纪年');
    fireEvent.change(input, { target: { value: '崇祯五年' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(router.state.location.pathname).toBe('/year/1632');
    expect(router.state.location.search).toBe('?era=chongzhen');
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1).toHaveTextContent('公元 1632 年');
    expect(h1).toHaveTextContent('壬申年（猴）');
    expect(screen.getAllByText(/明 · 崇祯五年/).length).toBeGreaterThan(0);
    expect(screen.getAllByText('正在查看').length).toBeGreaterThan(0);
  });

  it('输入公元年回车跳转到年份页', () => {
    const router = renderAt('/search');
    const input = screen.getByLabelText('搜索公元年份或历史纪年');
    fireEvent.change(input, { target: { value: '前221' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(router.state.location.pathname).toBe('/year/-221');
  });

  it('点击示例填入输入框并显示原地结果', async () => {
    renderAt('/search');
    fireEvent.click(screen.getByRole('button', { name: '1632' }));
    expect(screen.getByLabelText('搜索公元年份或历史纪年')).toHaveValue('1632');
    expect(await screen.findByText('公元 1632 年')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /查看当年全部纪年/ })).toHaveAttribute(
      'href',
      '/year/1632',
    );
  });
});

describe('?q= 原地结果（ResolutionPanel）', () => {
  it('重名年号「建元」列出候选', () => {
    renderAt('/search?q=' + encodeURIComponent('建元'));
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('「建元」');
    const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/era/jianyuan');
    expect(hrefs).toContain('/era/jianyuan-qianqin');
  });

  it('重名年号带年次「建元五年」给出公元年，越界候选给出提示', () => {
    renderAt('/search?q=' + encodeURIComponent('建元五年'));
    const links = screen.getAllByRole('link');
    const hrefs = links.map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/year/-136?era=jianyuan');
    expect(hrefs).toContain('/year/369?era=jianyuan-qianqin');
    expect(hrefs).toContain('/era/jianyuan-jin');
    expect(screen.getAllByText('年次超出此年号范围').length).toBeGreaterThan(0);
  });

  it('越界年次「垂拱五年」给出范围与末年链接', () => {
    renderAt('/search?q=' + encodeURIComponent('垂拱五年'));
    expect(screen.getByText('垂拱仅有 4 年（685—688）')).toBeInTheDocument();
    const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/era/chuigong');
    expect(hrefs).toContain('/year/688?era=chuigong');
  });

  it('错别字「崇真五年」给出纠错建议', () => {
    renderAt('/search?q=' + encodeURIComponent('崇真五年'));
    expect(screen.getByText(/没有找到「崇真」/)).toBeInTheDocument();
    const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/year/1632?era=chongzhen');
  });

  it('干支「壬申年」列出范围内年份', () => {
    renderAt('/search?q=' + encodeURIComponent('壬申年'));
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('壬申年');
    const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/year/1632');
    expect(hrefs).toContain('/year/12');
    expect(hrefs).not.toContain('/year/0');
  });

  it('无法识别时给出提示', () => {
    renderAt('/search?q=' + encodeURIComponent('乱写'));
    expect(screen.getByText('无法识别「乱写」')).toBeInTheDocument();
  });
});

describe('年份页', () => {
  it('/year/1632 显示公元年份、干支与并列纪年', () => {
    renderAt('/year/1632');
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1).toHaveTextContent('公元 1632 年');
    expect(h1).toHaveTextContent('壬申年（猴）');
    const main = screen.getByTestId('group-main');
    expect(within(main).getByText('明')).toBeInTheDocument();
    expect(within(main).getByText('崇祯五年')).toBeInTheDocument();
    expect(within(main).getByText('后金')).toBeInTheDocument();
    expect(within(main).getByText('天聪六年')).toBeInTheDocument();
    expect(screen.queryByTestId('group-rebel')).toBeNull();
    const nav = screen.getByRole('navigation', { name: '年份切换' });
    expect(within(nav).getByText(/1631年（崇祯四年）/)).toBeInTheDocument();
    expect(within(nav).getByText(/1633年（崇祯六年）/)).toBeInTheDocument();
  });

  it('/year/1644 民变政权默认折叠，点击展开', () => {
    renderAt('/year/1644');
    const main = screen.getByTestId('group-main');
    expect(within(main).getByText('崇祯十七年')).toBeInTheDocument();
    expect(within(main).getByText('顺治元年')).toBeInTheDocument();

    const rebel = screen.getByTestId('group-rebel');
    expect(within(rebel).queryByText('永昌元年')).toBeNull();
    const toggle = within(rebel).getByRole('button');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(within(rebel).getByText('永昌元年')).toBeInTheDocument();
    expect(within(rebel).getByText('大顺元年')).toBeInTheDocument();
  });

  it('/year/1632?era=tiancong 高亮对应纪年并显示定位卡', () => {
    renderAt('/year/1632?era=tiancong');
    expect(screen.getAllByText('正在查看')).toHaveLength(1);
    expect(screen.getAllByText(/后金 · 天聪六年/).length).toBeGreaterThan(0);
  });

  it('/year/1950 超出范围给出无纪年提示且无下一年', () => {
    renderAt('/year/1950');
    expect(screen.getByText('无年号纪年')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: '年份切换' })).not.toHaveTextContent('下一年');
  });

  it('/year/0 视为无效年份', () => {
    renderAt('/year/0');
    expect(screen.getByText('无效的年份')).toBeInTheDocument();
  });

  it('/year/-222 可查到秦王政纪年，不误报超出收录范围', () => {
    renderAt('/year/-222');
    const main = screen.getByTestId('group-main');
    expect(within(main).getByText('秦王政二十五年')).toBeInTheDocument();
    expect(screen.queryByText(/超出收录范围/)).toBeNull();
  });

  it('/year/-841 共和元年并列周与秦国纪年', () => {
    renderAt('/year/-841');
    const main = screen.getByTestId('group-main');
    expect(within(main).getByText('共和元年')).toBeInTheDocument();
    expect(within(main).getByText('秦仲四年')).toBeInTheDocument();
    expect(screen.queryByText(/超出收录范围/)).toBeNull();
  });
});

describe('年号详情页', () => {
  it('/era/chongzhen?year=1632 逐年 17 行并高亮当前年', async () => {
    renderAt('/era/chongzhen?year=1632');
    const rows = await screen.findAllByTestId('era-year-row');
    expect(rows).toHaveLength(17);
    expect(rows[0]).toHaveTextContent('崇祯元年');
    expect(rows[0]).toHaveTextContent('1628');
    const current = rows.filter((r) => r.getAttribute('aria-current') === 'true');
    expect(current).toHaveLength(1);
    expect(current[0]).toHaveTextContent('崇祯五年');
    expect(current[0]).toHaveTextContent('1632');
    expect(current[0]).toHaveTextContent('壬申');
    const nav = screen.getByRole('navigation', { name: '相邻纪年' });
    expect(within(nav).getByText(/天启/)).toBeInTheDocument();
    expect(within(nav).queryByText(/下一纪年/)).toBeNull();
  });

  it('/era/chongzhen 注入年号标题与描述', async () => {
    renderAt('/era/chongzhen?year=1632');
    await screen.findAllByTestId('era-year-row');
    expect(document.title).toBe('崇祯 · 年轮');
    expect(metaContent('name', 'description')).toContain('1628—1644');
    expect(metaContent('property', 'og:title')).toBe('崇祯 · 年轮');
    expect(metaContent('property', 'og:description')).toContain('共 17 年');
    expect(document.head.querySelector('link[rel="canonical"]')).not.toBeNull();
  });

  it('/era/not-exist 显示未找到', async () => {
    renderAt('/era/not-exist');
    expect(await screen.findByText('没有找到这个年号')).toBeInTheDocument();
  });
});

describe('浏览与详情页', () => {
  it('/browse 列出各时期朝代，可筛选年号', async () => {
    renderAt('/browse');
    expect(await screen.findByRole('heading', { level: 1, name: '按朝代浏览' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /明/ })).toHaveAttribute('href', '/dynasty/ming');

    fireEvent.change(screen.getByLabelText('筛选年号'), { target: { value: '崇祯' } });
    const links = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    expect(links).toContain('/era/chongzhen');
  });

  it('/browse 筛选繁体「貞觀」命中多条', async () => {
    renderAt('/browse');
    await screen.findByRole('heading', { level: 1, name: '按朝代浏览' });
    fireEvent.change(screen.getByLabelText('筛选年号'), { target: { value: '貞觀' } });
    const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/era/zhenguan');
    expect(hrefs).toContain('/era/zhenguan-xixia');
  });

  it('/browse 筛选无结果给出空状态', async () => {
    renderAt('/browse');
    await screen.findByRole('heading', { level: 1, name: '按朝代浏览' });
    fireEvent.change(screen.getByLabelText('筛选年号'), { target: { value: '不存在的年号' } });
    expect(screen.getByText(/没有找到与「不存在的年号」匹配的纪年/)).toBeInTheDocument();
  });

  it('/dynasty/ming 列出政权并可进入', async () => {
    renderAt('/dynasty/ming');
    expect(await screen.findByRole('heading', { level: 1, name: '明' })).toBeInTheDocument();
    const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/regime/ming-main');
    expect(hrefs).toContain('/regime/nanming');
    expect(document.title).toBe('明 · 年轮');
  });

  it('/regime/ming-main 显示帝王与纪年时间线', async () => {
    renderAt('/regime/ming-main');
    expect(await screen.findByRole('heading', { level: 1, name: '明' })).toBeInTheDocument();
    const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/era/hongwu');
    expect(hrefs).toContain('/era/chongzhen');
    expect(screen.getByText('纪年时间线')).toBeInTheDocument();
  });

  it('/about 显示数据说明与反馈邮箱', async () => {
    renderAt('/about');
    expect(
      await screen.findByRole('heading', { level: 1, name: '关于与数据说明' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'whoitao@163.com' })).toHaveAttribute(
      'href',
      'mailto:whoitao@163.com',
    );
    expect(screen.getByText(/公元前 841 年共和元年/)).toBeInTheDocument();
  });

  it('未知路径显示 404', () => {
    renderAt('/nope');
    expect(screen.getByText('页面没有找到')).toBeInTheDocument();
  });
});

describe('SEO 元信息与分享', () => {
  it('年份页注入标题、描述与 OG 标签', () => {
    renderAt('/year/1632');
    expect(document.title).toBe('公元 1632 年 · 年轮');
    expect(metaContent('name', 'description')).toContain('崇祯五年');
    expect(metaContent('name', 'description')).toContain('天聪六年');
    expect(metaContent('property', 'og:title')).toBe('公元 1632 年 · 年轮');
    expect(metaContent('property', 'og:description')).toContain('壬申年');
    expect(metaContent('name', 'twitter:title')).toBe('公元 1632 年 · 年轮');
    expect(document.head.querySelector('link[rel="canonical"]')).not.toBeNull();
  });

  it('未收录年份的描述标注超出范围', () => {
    renderAt('/year/1950');
    expect(document.title).toBe('公元 1950 年 · 年轮');
    expect(metaContent('name', 'description')).toContain('超出收录范围');
  });

  it('回到首页时重置为站点默认标题与描述', () => {
    renderAt('/search?q=' + encodeURIComponent('乱写'));
    expect(document.title).toBe('年轮 · 中国历史纪年 ↔ 公元纪年');
    expect(metaContent('name', 'description')).toContain('双向换算工具');
  });

  it('分享按钮复制当前地址并提示已复制', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    renderAt('/year/1632');
    fireEvent.click(screen.getByRole('button', { name: /分享本页/ }));
    expect(await screen.findByText('已复制链接')).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith(window.location.href);
  });
});

function pointerEvent(type: string, clientY: number): Event {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.assign(event, {
    clientX: 0,
    clientY,
    pointerId: 1,
    pointerType: 'mouse',
    button: 0,
    isPrimary: true,
  });
  return event;
}

describe('时间轴', () => {
  beforeEach(() => {
    // 跳转动画降级为瞬时定位，避免测试中出现未包裹的 rAF 更新
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: true,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const axis = () => screen.findByRole('slider', { name: '公元纪年时间轴' });

  it('默认定位 1044 年并展示庆历四年', async () => {
    renderAt('/timeline');
    expect(await screen.findByRole('heading', { level: 1, name: '时间轴' })).toBeInTheDocument();
    const slider = await axis();
    expect(slider).toHaveAttribute('aria-orientation', 'vertical');
    expect(slider).toHaveAttribute('aria-valuenow', '1044');
    expect(screen.getByTestId('timeline-primary')).toHaveTextContent('宋');
    expect(within(screen.getByTestId('group-main')).getByText('庆历四年')).toBeInTheDocument();
  });

  it('?year=1632 定位明并列出后金与并存政权', async () => {
    renderAt('/timeline?year=1632');
    const slider = await axis();
    expect(slider).toHaveAttribute('aria-valuenow', '1632');
    expect(slider).toHaveAttribute('aria-valuetext', '公元 1632 年，明，崇祯五年');
    expect(screen.getByTestId('timeline-primary')).toHaveTextContent('明');
    expect(screen.getByTestId('timeline-coexisting')).toHaveTextContent('后金');
    const main = screen.getByTestId('group-main');
    expect(within(main).getByText('崇祯五年')).toBeInTheDocument();
    expect(within(main).getByText('天聪六年')).toBeInTheDocument();
  });

  it('?year=1644 列出全部并列纪年，民变默认折叠', async () => {
    renderAt('/timeline?year=1644');
    await axis();
    const main = screen.getByTestId('group-main');
    expect(within(main).getByText('崇祯十七年')).toBeInTheDocument();
    expect(within(main).getByText('顺治元年')).toBeInTheDocument();
    expect(within(screen.getByTestId('group-rebel')).queryByText('永昌元年')).toBeNull();
    expect(screen.getByTestId('timeline-coexisting')).toHaveTextContent('清');
  });

  it('?year=-841 定位周并列出秦仲四年', async () => {
    renderAt('/timeline?year=-841');
    const slider = await axis();
    expect(slider).toHaveAttribute('aria-valuenow', '-841');
    expect(slider).toHaveAttribute('aria-valuetext', '公元前 841 年，周，共和元年');
    const main = screen.getByTestId('group-main');
    expect(within(main).getByText('共和元年')).toBeInTheDocument();
    expect(within(main).getByText('秦仲四年')).toBeInTheDocument();
  });

  it('?year=0 回退到默认年', async () => {
    renderAt('/timeline?year=0');
    expect(await axis()).toHaveAttribute('aria-valuenow', '1044');
  });

  it('?year=1950 回退到默认年', async () => {
    renderAt('/timeline?year=1950');
    expect(await axis()).toHaveAttribute('aria-valuenow', '1044');
  });

  it('键盘步进并在两端钳制', async () => {
    renderAt('/timeline?year=1632');
    const slider = await axis();
    fireEvent.keyDown(slider, { key: 'ArrowUp' });
    expect(slider).toHaveAttribute('aria-valuenow', '1631');
    fireEvent.keyDown(slider, { key: 'ArrowUp', shiftKey: true });
    expect(slider).toHaveAttribute('aria-valuenow', '1621');
    fireEvent.keyDown(slider, { key: 'PageUp' });
    expect(slider).toHaveAttribute('aria-valuenow', '1521');
    fireEvent.keyDown(slider, { key: 'Home' });
    expect(slider).toHaveAttribute('aria-valuenow', '-841');
    fireEvent.keyDown(slider, { key: 'ArrowUp' });
    expect(slider).toHaveAttribute('aria-valuenow', '-841');
    fireEvent.keyDown(slider, { key: 'End' });
    expect(slider).toHaveAttribute('aria-valuenow', '1949');
    fireEvent.keyDown(slider, { key: 'ArrowDown' });
    expect(slider).toHaveAttribute('aria-valuenow', '1949');
  });

  it('前 1 年与公元 1 年相邻，不出现 0 年', async () => {
    renderAt('/timeline?year=-1');
    const slider = await axis();
    fireEvent.keyDown(slider, { key: 'ArrowDown' });
    expect(slider).toHaveAttribute('aria-valuenow', '1');
    fireEvent.keyDown(slider, { key: 'ArrowUp' });
    expect(slider).toHaveAttribute('aria-valuenow', '-1');
  });

  it('滚轮滚动时间', async () => {
    renderAt('/timeline?year=1632');
    const slider = await axis();
    expect(fireEvent.wheel(slider, { deltaY: 100 })).toBe(false);
    expect(slider).toHaveAttribute('aria-valuenow', '1695');
    expect(fireEvent.wheel(slider, { deltaY: -360 })).toBe(false);
    expect(slider).toHaveAttribute('aria-valuenow', '1470');
  });

  it('在轴右端继续向外滚动时不拦截页面滚动', async () => {
    renderAt('/timeline?year=1949');
    const slider = await axis();
    expect(fireEvent.wheel(slider, { deltaY: 100 })).toBe(true);
    expect(slider).toHaveAttribute('aria-valuenow', '1949');
  });

  it('点击主带定位到对应年份', async () => {
    renderAt('/timeline?year=1632');
    const slider = await axis();
    fireEvent(slider, pointerEvent('pointerdown', 200));
    fireEvent(slider, pointerEvent('pointerup', 200));
    expect(slider).toHaveAttribute('aria-valuenow', '1607');
  });

  it('拖拽平移时间，松手不触发点击定位', async () => {
    renderAt('/timeline?year=1632');
    const slider = await axis();
    fireEvent(slider, pointerEvent('pointerdown', 400));
    fireEvent(slider, pointerEvent('pointermove', 350));
    expect(slider).toHaveAttribute('aria-valuenow', '1663');
    fireEvent(slider, pointerEvent('pointerup', 350));
    expect(slider).toHaveAttribute('aria-valuenow', '1663');
  });

  it('缩放切换视窗跨度且当前年保持不变', async () => {
    renderAt('/timeline?year=1632');
    const slider = await axis();
    expect(screen.getByText('视窗跨度 300 年')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '减小视窗跨度' }));
    expect(screen.getByText('视窗跨度 200 年')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '增大视窗跨度' }));
    fireEvent.click(screen.getByRole('button', { name: '增大视窗跨度' }));
    expect(screen.getByText('视窗跨度 400 年')).toBeInTheDocument();
    expect(slider).toHaveAttribute('aria-valuenow', '1632');
    fireEvent.keyDown(slider, { key: '+' });
    expect(screen.getByText('视窗跨度 500 年')).toBeInTheDocument();
  });

  it('年份跳转：合法输入定位，非法输入内联提示', async () => {
    renderAt('/timeline?year=1632');
    const slider = await axis();
    const input = screen.getByLabelText('跳转到公元年份');
    const form = input.closest('form')!;

    fireEvent.change(input, { target: { value: '前841' } });
    fireEvent.submit(form);
    expect(slider).toHaveAttribute('aria-valuenow', '-841');

    fireEvent.change(input, { target: { value: '0' } });
    fireEvent.submit(form);
    expect(screen.getByText('请输入公元年份（如 1632、前841）')).toBeInTheDocument();
    expect(slider).toHaveAttribute('aria-valuenow', '-841');

    fireEvent.change(input, { target: { value: '1950' } });
    fireEvent.submit(form);
    expect(screen.getByText('年份需在 前841—1949 之间')).toBeInTheDocument();
    expect(slider).toHaveAttribute('aria-valuenow', '-841');
  });

  it('当前年变化后写回地址栏', async () => {
    renderAt('/timeline?year=1632');
    const slider = await axis();
    fireEvent.keyDown(slider, { key: 'ArrowLeft' });
    await waitFor(() => expect(window.location.search).toBe('?year=1631'));
  });

  it('注入标题、描述与不带参数的规范链接', async () => {
    renderAt('/timeline?year=1632');
    await axis();
    expect(document.title).toBe('时间轴 · 年轮');
    expect(metaContent('name', 'description')).toContain('公元前 841 年');
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toMatch(
      /\/$/,
    );
  });

  it('年份页提供时间轴入口', () => {
    renderAt('/year/1632');
    expect(screen.getByRole('link', { name: '在时间轴上查看' })).toHaveAttribute(
      'href',
      '/timeline?year=1632',
    );
  });
});
