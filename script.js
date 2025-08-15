document.addEventListener('DOMContentLoaded', () => {
    // --- DOM Element Selection ---
    const fileInput = document.getElementById('fileInput');
    const analyzeBtn = document.getElementById('analyzeBtn');
    const imagePreviewContainer = document.getElementById('imagePreviewContainer');
    const imagePreview = document.getElementById('imagePreview');
    const messageContainer = document.getElementById('messageContainer');
    const resultsSection = document.getElementById('resultsSection');
    const pageLoader = document.querySelector('.page-loader');

    // --- Configuration ---
    const API_URL = 'http://localhost:8000/predict';
    const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
    const ALLOWED_FILE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

    // --- Page Load Animation ---
    window.onload = () => {
        setTimeout(() => {
            pageLoader.classList.add('hidden');
        }, 500); // Allow time for initial animations to settle
    };

    // --- Event Listeners ---
    fileInput.addEventListener('change', handleFileSelect);
    analyzeBtn.addEventListener('click', handleAnalyze);

    // --- Functions ---
    function handleFileSelect(event) {
        const file = event.target.files[0];
        resetUI();

        if (!file) return;

        // File Validation
        if (!ALLOWED_FILE_TYPES.includes(file.type)) {
            displayMessage('error', 'Invalid file type. Please select a JPG, PNG, or WEBP.');
            fileInput.value = '';
            return;
        }
        if (file.size > MAX_FILE_SIZE) {
            displayMessage('error', `File is too large. Maximum size is ${MAX_FILE_SIZE / 1024 / 1024} MB.`);
            fileInput.value = '';
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            imagePreview.src = e.target.result;
            imagePreviewContainer.classList.remove('hidden');
        };
        reader.readAsDataURL(file);
        
        analyzeBtn.disabled = false;
        displayMessage('info', 'Image selected. Ready to analyze.');
    }

    async function handleAnalyze() {
        const file = fileInput.files[0];
        if (!file) {
            displayMessage('error', "Please select an image file first!");
            return;
        }

        setLoadingState(true);

        const formData = new FormData();
        formData.append("file", file);

        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                body: formData,
            });
            const result = await response.json();
            
            if (!response.ok) {
                throw new Error(result.detail || 'An unknown API error occurred.');
            }

            displayMessage('success', `Analysis complete for "${result.filename}"`);
            renderPredictions(result.predictions);

        } catch (error) {
            displayMessage('error', `Error: ${error.message}`);
            console.error('Fetch Error:', error);
        } finally {
            setLoadingState(false);
        }
    }
    
    function renderPredictions(predictions) {
        resultsSection.innerHTML = ''; // Clear previous results
        if (!predictions || predictions.length === 0) {
            resultsSection.innerHTML = '<p>No predictions were returned.</p>';
            return;
        }

        predictions.forEach(p => {
            const confidenceLevel = getConfidenceLevel(p.confidence);
            const itemDiv = document.createElement('div');
            itemDiv.className = `prediction-item`;
            
            // The innerHTML now includes all fields from your JSON description
            itemDiv.innerHTML = `
                <h4>${p.predicted_name}</h4>
                <div class="confidence-badge ${confidenceLevel}">
                    ${(p.confidence * 100).toFixed(2)}%
                </div>
                <hr style="border-color: rgba(255,255,255,0.1); margin: 15px 0;">
                <p><strong>Overview:</strong> ${p.description}</p>
                ${p.symptoms ? `<p><strong>Symptoms:</strong> ${p.symptoms}</p>` : ''}
                ${p.precautions ? `<p><strong>Precautions:</strong> ${p.precautions}</p>` : ''}
                ${p.treatment ? `<p><strong>Treatment:</strong> ${p.treatment}</p>` : ''}
            `;
            resultsSection.appendChild(itemDiv);
        });
        resultsSection.classList.remove('hidden');
    }

    function setLoadingState(isLoading) {
        if (isLoading) {
            analyzeBtn.disabled = true;
            analyzeBtn.innerHTML = '<div class="loading-spinner"></div><span>Analyzing...</span>';
            messageContainer.innerHTML = '';
            resultsSection.classList.add('hidden');
        } else {
            analyzeBtn.disabled = false;
            analyzeBtn.innerHTML = '<i class="fa-solid fa-brain"></i><span>Analyze Again</span>';
        }
    }
    
    function displayMessage(type, message) {
        messageContainer.innerHTML = `
            <div class="message ${type}">
                <i class="fa-solid ${type === 'error' ? 'fa-circle-xmark' : 'fa-circle-info'}"></i>
                <span>${message}</span>
            </div>
        `;
    }
    
    function getConfidenceLevel(confidence) {
        if (confidence > 0.9) return 'high';
        if (confidence > 0.7) return 'medium';
        return 'low';
    }

    function resetUI() {
        analyzeBtn.disabled = true;
        imagePreviewContainer.classList.add('hidden');
        resultsSection.classList.add('hidden');
        resultsSection.innerHTML = '';
        messageContainer.innerHTML = '';
    }
});