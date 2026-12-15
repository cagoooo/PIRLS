/**
 * PIRLS 蝞∠�敺�蝱 - JavaScript �讛摩
 * �蠘�嚗帋��� Excel 瑼娍���圾�𣂼�摰嫘���誯� API �脣�憿𣬚�
 */

// ==========================================================================
// 閮剖�
// ==========================================================================
// API URL ��覔�𡁶兛憓�䌊�閗矽��
// �脣��箇�頝臬�嚗��𡁶鍂��𧋦嚗峕𣈲��遙�誩�頝臬��函蔡嚗�
const getBasePath = () => {
    const pathname = window.location.pathname;
    
    // 蝘駁膄��辣�㵪��芯��嗵𤌍��楝敺�
    // 靘见�嚗�/smes/PIRLS2/index.html �� /smes/PIRLS2
    //       /apps/reading/upload.html �� /apps/reading
    const lastSlashIndex = pathname.lastIndexOf('/');
    const dir = pathname.substring(0, lastSlashIndex);
    
    // 憒���舀覔�桅�銝讠���辣嚗�� /index.html嚗㚁�餈𥪜�蝛箏�蝚虫葡
    if (!dir || dir === '') return '';
    
    return dir;
};
const BASE_PATH = getBasePath();

const API_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' 
    ? 'http://127.0.0.1:3001' 
    : `${window.location.origin}${BASE_PATH}`;

// ==========================================================================
// �典�霈𦠜彍
// ==========================================================================
let parsedData = null;
let uploadedFile = null; // �脣�銝𠰴����獢�
let existingQuestions = [];
let nextAvailableId = 1;
let apiAvailable = false;

// ==========================================================================
// �嘥���
// ==========================================================================
document.addEventListener('DOMContentLoaded', async () => {
    // 瑼Ｘ䰻 API �臬炏�舐鍂
    await checkApiStatus();

    // 頛匧��暹�憿𣬚�鞈��
    await loadExistingData();

    // 閮剖��𡝗𦆮鈭衤辣
    setupDragDrop();

    // 閮剖�瑼娍�頛詨�鈭衤辣
    document.getElementById('file-input').addEventListener('change', handleFileSelect);
});

// ==========================================================================
// 瑼Ｘ䰻 API ����
// ==========================================================================
async function checkApiStatus() {
    try {
        const response = await fetch(`${API_URL}/api/questions`, { method: 'GET' });
        if (response.ok) {
            apiAvailable = true;
            console.log('�� API 隡箸��典歇���');
        } else {
            // API 蝡舫�摮睃銁雿���鮋𥲤隤歹�憒� 404嚗�
            apiAvailable = false;
            console.log('�𩤃� API 蝡舫�銝滚虾�剁�撠�蝙�其�頛㗇芋撘�');
        }
    } catch (e) {
        apiAvailable = false;
        console.log('�𩤃� API 隡箸��冽𧊋�笔�嚗��雿輻鍂銝贝�璅∪�');
    }
}

// ==========================================================================
// 頛匧��暹�鞈��
// ==========================================================================
async function loadExistingData() {
    try {
        // �芸�雿輻鍂 API
        if (apiAvailable) {
            const response = await fetch(`${API_URL}/api/questions`);
            if (response.ok) {
                const data = await response.json();
                nextAvailableId = data.nextId || 1;
                document.getElementById('total-count').textContent = data.count || 0;
                return;
            }
        }

        // �嗵鍂嚗𡁶凒�亥��� JSON
        const response = await fetch(`${BASE_PATH}/data/questions.json?t=` + Date.now());
        if (response.ok) {
            existingQuestions = await response.json();
            nextAvailableId = Math.max(...existingQuestions.map(q => q.id), 0) + 1;
            document.getElementById('total-count').textContent = existingQuestions.length;
        }
    } catch (e) {
        console.error('頛匧�憿�澈憭望�:', e);
        document.getElementById('total-count').textContent = '0';
    }
}

// ==========================================================================
// 閮剖��𡝗𦆮
// ==========================================================================
function setupDragDrop() {
    const uploadZone = document.getElementById('upload-zone');

    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        uploadZone.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
        });
    });

    ['dragenter', 'dragover'].forEach(eventName => {
        uploadZone.addEventListener(eventName, () => {
            uploadZone.classList.add('dragover');
        });
    });

    ['dragleave', 'drop'].forEach(eventName => {
        uploadZone.addEventListener(eventName, () => {
            uploadZone.classList.remove('dragover');
        });
    });

    uploadZone.addEventListener('drop', (e) => {
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            handleFile(files[0]);
        }
    });

    uploadZone.addEventListener('click', () => {
        document.getElementById('file-input').click();
    });
}

// ==========================================================================
// 瑼娍��豢��閧�
// ==========================================================================
function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file) {
        handleFile(file);
    }
}

function handleFile(file) {
    if (!file.name.match(/\.(xlsx|xls)$/i)) {
        alert('隢衤��� Excel 瑼娍�嚗�.xlsx �� .xls嚗�');
        return;
    }

    // �脣�瑼娍�靘𥕦�蝥� API 銝𠰴�雿輻鍂
    uploadedFile = file;

    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const workbook = new ExcelJS.Workbook();
            await workbook.xlsx.load(e.target.result);
            parseExcel(workbook);
        } catch (err) {
            console.error('閫��憭望�:', err);
            alert('瑼娍�閫��憭望�嚗諹�蝣箄��澆�甇�Ⅱ��n\n�航炊閮𦠜�嚗�' + err.message);
        }
    };
    reader.readAsArrayBuffer(file);
}

// ==========================================================================
// 閫�� Excel
// ==========================================================================
function parseExcel(workbook) {
    const worksheet = workbook.worksheets[0];
    const data = [];
    for (let r = 1; r <= worksheet.rowCount; r++) {
        const row = worksheet.getRow(r);
        const cells = [];
        for (let c = 1; c <= Math.max(worksheet.columnCount, row.cellCount); c++) {
            const v = row.getCell(c).value;
            cells.push(v === null || v === undefined ? '' : (typeof v === 'object' && Array.isArray(v.richText) ? v.richText.map(p => p.text || '').join('') : String(v.result ?? v.text ?? v)));
        }
        data.push(cells);
    }

    // 撠𧢲𪄳��鉄�屸鰐霈�蝝𣳇�憿𣬚��滨�銵�
    let dataStartRow = 0;

    for (let i = 0; i < data.length; i++) {
        const row = data[i];
        const secondCell = String(row[1] || '');
        const contentCell = String(row[6] || '');

        if (secondCell.includes('�梯�蝝𣳇�憿𣬚�') && contentCell.length > 100) {
            dataStartRow = i;
            break;
        }
    }

    if (dataStartRow === 0) {
        // �嗵鍂�寞�
        let lastHeaderRow = 0;
        for (let i = 0; i < data.length; i++) {
            const firstCell = String(data[i][0] || '');
            if (firstCell.includes('蝺刻�') && firstCell.includes('敹�‵')) {
                lastHeaderRow = i;
            }
        }
        for (let i = lastHeaderRow + 1; i < data.length; i++) {
            const firstCell = String(data[i][0] || '');
            if (!isNaN(parseInt(firstCell)) && !firstCell.includes('_')) {
                dataStartRow = i;
                break;
            }
        }
    }

    // 閫�����鞈��
    const articleRow = data[dataStartRow];
    const title = articleRow[5] || '';
    const contentRaw = articleRow[6] || '';

    const content = contentRaw
        .split('\n')
        .map(p => p.trim())
        .filter(p => p.length > 0);

    // 閫��憿𣬚𤌍
    const questions = [];
    for (let i = dataStartRow + 1; i < data.length; i++) {
        const row = data[i];
        const rowId = String(row[0] || '');

        if (rowId.includes('_')) {
            const questionText = row[8] || '';
            const optionA = row[10] || '';
            const optionB = row[12] || '';
            const optionC = row[14] || '';
            const optionD = row[16] || '';
            const optionE = row[18] || '';
            const correctAnswer = String(row[20] || '').toLowerCase();
            const explanation = row[21] || '';

            if (questionText.trim()) {
                const options = [optionA, optionB, optionC, optionD];
                if (optionE) options.push(optionE);

                // �斗𪃾憿��
                let questionType = '�湔𦻖�𣂼�閮𦠜�';
                if (explanation.includes('�湔𦻖�刻�')) {
                    questionType = '�湔𦻖�刻�';
                } else if (explanation.includes('閰桅���㟲��') || explanation.includes('閰桅�')) {
                    questionType = '閰桅���㟲��';
                } else if (explanation.includes('閰蓥摯��鸌��') || explanation.includes('閰蓥摯')) {
                    questionType = '閰蓥摯��鸌��';
                }

                let hint = explanation;
                if (hint && !hint.startsWith('�鞟內')) {
                    hint = '�鞟內嚗�' + hint;
                }

                questions.push({
                    question: questionText.trim(),
                    type: questionType,
                    options: options.filter(o => o.trim()),
                    answer: correctAnswer.charAt(0),
                    hint: hint
                });
            }
        }
    }

    if (!title || content.length === 0 || questions.length === 0) {
        alert('�⊥�閫���㗇����蝯���辷�隢讠Ⅱ隤齿�獢�聢撘𤩺迤蝣箝��');
        return;
    }

    // �脣�閫��蝯鞉�
    parsedData = { title, content, questions };

    // 憿舐內�鞱汗
    showPreview();
}

// ==========================================================================
// 憿舐內�鞱汗
// ==========================================================================
function showPreview() {
    // �湔鰵�鞱汗�批捆
    document.getElementById('preview-title').textContent = parsedData.title;
    document.getElementById('paragraph-count').textContent = parsedData.content.length;
    document.getElementById('preview-content').innerHTML = parsedData.content
        .map((p, i) => `<p style="margin-bottom: 8px;"><strong>${i + 1}.</strong> ${p.substring(0, 100)}${p.length > 100 ? '...' : ''}</p>`)
        .join('');

    document.getElementById('question-count').textContent = parsedData.questions.length;
    document.getElementById('preview-questions').innerHTML = parsedData.questions
        .map((q, i) => `
            <div class="question-item">
                <strong>${i + 1}.</strong> ${q.question}
                <span class="question-type">${q.type}</span>
            </div>
        `)
        .join('');

    // 閮剖�撱箄降 ID
    document.getElementById('article-id').placeholder = nextAvailableId;

    // ����唳郊撽� 2
    goToStep(2);
}

// ==========================================================================
// �脣�憿𣬚�
// ==========================================================================
async function saveQuiz() {
    const idInput = document.getElementById('article-id');
    const articleId = parseInt(idInput.value) || nextAvailableId;

    // 憒�� API �舐鍂嚗屸�誯� API �脣�
    if (apiAvailable && uploadedFile) {
        try {
            const formData = new FormData();
            formData.append('file', uploadedFile);
            formData.append('articleId', articleId);

            const response = await fetch(`${API_URL}/api/upload`, {
                method: 'POST',
                body: formData
            });

            const result = await response.json();

            if (result.success) {
                // 憿舐內�𣂼�蝯鞉�
                document.getElementById('result-id').textContent = result.articleId;
                document.getElementById('result-title').textContent = result.title;
                document.getElementById('result-questions').textContent = result.questionCount + ' 憿�';
                document.getElementById('test-link').href = result.testUrl;

                // ����唳郊撽� 3
                goToStep(3);
                return;
            } else {
                throw new Error(result.error || '�脣�憭望�');
            }
        } catch (e) {
            console.error('API �脣�憭望�:', e);
            alert('API �脣�憭望�嚗�' + e.message + '\n\n撠���𥕦�銝贝�璅∪�...');
        }
    }

    // �嗵鍂�寞�嚗帋�頛㗇�獢�芋撘�
    // 瑼Ｘ䰻 ID �臬炏撌脣���
    const existingIndex = existingQuestions.findIndex(q => q.id === articleId);
    if (existingIndex !== -1) {
        if (!confirm(`憿𣬚� ID ${articleId} 撌脣��剁�蝣箏�閬���见�嚗鬮)) {
            return;
        }
    }

    // 撱箇��圈�蝯�
    const newArticle = {
        id: articleId,
        title: parsedData.title,
        content: parsedData.content,
        questions: parsedData.questions
    };

    // �湔鰵鞈��
    if (existingIndex !== -1) {
        existingQuestions[existingIndex] = newArticle;
    } else {
        existingQuestions.push(newArticle);
        existingQuestions.sort((a, b) => a.id - b.id);
    }

    // �Ｙ� JSON 瑼娍��批捆
    const jsonContent = JSON.stringify(existingQuestions, null, 2);
    const jsonBlob = new Blob([jsonContent], { type: 'application/json' });
    const jsonUrl = URL.createObjectURL(jsonBlob);

    // �Ｙ� index.html �湔鰵�批捆
    const indexEntry = `            { id: ${articleId}, title: "${parsedData.title}" }`;

    // 憿舐內蝯鞉�
    document.getElementById('result-id').textContent = articleId;
    document.getElementById('result-title').textContent = parsedData.title;
    document.getElementById('result-questions').textContent = parsedData.questions.length + ' 憿�';
    document.getElementById('test-link').href = `${BASE_PATH}/quiz.html?id=${articleId}`;

    // �芸�銝贝� JSON 瑼娍�
    const downloadLink = document.createElement('a');
    downloadLink.href = jsonUrl;
    downloadLink.download = 'questions.json';
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);

    // 憿舐內 index.html �湔鰵隤芣�
    setTimeout(() => {
        alert(`�� questions.json 撌脖�頛㚁�\n\n隢见嘑銵䔶誑銝𧢲郊撽笔��鞱身摰𡄯�\n\n1. 撠��頛厩� questions.json �曉� data 鞈��憭橘�閬���𦠜�獢��\n\n2. �� index.html �� articles ���銝剜鰵憓痹�\n${indexEntry}`);
    }, 500);

    // ����唳郊撽� 3
    goToStep(3);
}

// ==========================================================================
// 甇仿����
// ==========================================================================
function goToStep(step) {
    // �梯����㗇郊撽�
    document.querySelectorAll('.step-content').forEach(el => {
        el.classList.remove('active');
    });
    document.querySelectorAll('.steps-indicator .step').forEach(el => {
        el.classList.remove('active');
    });

    // 憿舐內�格�甇仿�
    document.getElementById(`step-${step}`).classList.add('active');
    document.getElementById(`step-${step}-indicator`).classList.add('active');

    // 璅躰�撌脣��鞟�甇仿�
    for (let i = 1; i < step; i++) {
        document.getElementById(`step-${i}-indicator`).classList.add('completed');
    }
}

// ==========================================================================
// �滨蔭銝𠰴�
// ==========================================================================
function resetUpload() {
    parsedData = null;
    document.getElementById('file-input').value = '';
    document.getElementById('article-id').value = '';

    // �齿鰵頛匧�鞈��
    loadExistingData();

    // �𧼮�甇仿� 1
    document.querySelectorAll('.steps-indicator .step').forEach(el => {
        el.classList.remove('active', 'completed');
    });
    document.getElementById('step-1-indicator').classList.add('active');

    document.querySelectorAll('.step-content').forEach(el => {
        el.classList.remove('active');
    });
    document.getElementById('step-1').classList.add('active');
}

// 撠�遆撘𤩺𠂔�脣��典�
window.resetUpload = resetUpload;
window.saveQuiz = saveQuiz;

// ==========================================================================
// 自動同步到 VM
// ==========================================================================
async function syncToVM() {
    const VM_URL = localStorage.getItem('vmUrl') || 'https://read.smes.tyc.edu.tw/smes/PIRLS';
    const autoSyncEnabled = localStorage.getItem('autoSync') !== 'false';
    
    if (!autoSyncEnabled) {
        console.log('?? 自動同步已停用');
        return;
    }
    
    try {
        showSyncStatus('正在同步到線上網站...');
        
        const response = await fetch(`/data/questions.json?t=` + Date.now());
        if (!response.ok) throw new Error('無法讀取 questions.json');
        
        const questions = await response.json();
        const token = localStorage.getItem('adminToken');
        if (!token) throw new Error('未登入管理員');
        
        const syncResponse = await fetch(`/api/sync-from-local`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': token
            },
            body: JSON.stringify({ questions })
        });
        
        const result = await syncResponse.json();
        
        if (result.success) {
            showSyncStatus(`? 已自動同步  個題組到線上網站`, 'success');
            console.log(`[Sync] 同步成功:  個題組`);
        } else {
            throw new Error(result.error);
        }
        
    } catch (e) {
        console.error('[Sync] 同步失敗:', e);
        showSyncStatus('?? 自動同步失敗：' + e.message, 'warning');
    }
}

function showSyncStatus(message, type = 'info') {
    let statusEl = document.getElementById('sync-status');
    if (!statusEl) {
        statusEl = document.createElement('div');
        statusEl.id = 'sync-status';
        statusEl.style.cssText = 'position:fixed;bottom:20px;right:20px;background:#333;color:white;padding:15px 20px;border-radius:8px;box-shadow:0 4px 12px rgba(0,0,0,0.3);z-index:9999;font-size:14px;max-width:300px';
        document.body.appendChild(statusEl);
    }
    if (type === 'success') statusEl.style.background = '#00a86b';
    else if (type === 'warning') statusEl.style.background = '#ff9800';
    else statusEl.style.background = '#333';
    
    statusEl.textContent = message;
    statusEl.style.display = 'block';
    if (type !== 'info') setTimeout(() => statusEl.style.display = 'none', 3000);
}
