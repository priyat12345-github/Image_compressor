document.addEventListener('DOMContentLoaded', () => {
    // === UI Elements ===
    const uploadZone = document.getElementById('upload-zone');
    const fileInput = document.getElementById('file-input');
    const workspace = document.getElementById('workspace');
    const imageGrid = document.getElementById('image-grid');
    const galleryHeader = document.getElementById('gallery-header');
    const imageCountSpan = document.getElementById('image-count');
    const themeToggle = document.getElementById('theme-toggle');
    
    // Settings elements
    const presetSelect = document.getElementById('preset-select');
    const formatSelect = document.getElementById('format-select');
    const qualitySlider = document.getElementById('quality-slider');
    const qualityValue = document.getElementById('quality-value');
    const resizeWidth = document.getElementById('resize-width');
    const resizeHeight = document.getElementById('resize-height');
    const linkDimensionsBtn = document.getElementById('link-dimensions');
    const removeExifCheckbox = document.getElementById('remove-exif');
    
    // Actions elements
    const compressAllBtn = document.getElementById('compress-all-btn');
    const downloadZipBtn = document.getElementById('download-zip-btn');
    const clearAllBtn = document.getElementById('clear-all-btn');
    
    // Stats elements
    const globalSavedSize = document.getElementById('global-saved-size');
    const globalSavedPercent = document.getElementById('global-saved-percent');

    // Comparison Modal elements
    const modal = document.getElementById('comparison-modal');
    const closeModalBtn = document.querySelector('.close-modal');
    const compareBefore = document.getElementById('compare-before');
    const compareAfter = document.getElementById('compare-after');
    const comparisonSlider = document.getElementById('comparison-slider');
    const comparisonContainer = document.getElementById('comparison-container');

    // === State ===
    let filesData = []; // Array of { id, file, originalDataUrl, compressedBlob, stats }
    let maintainAspectRatio = true;
    let isDraggingSlider = false;

    // === Presets Configuration ===
    const presets = {
        web: { format: 'image/webp', quality: 80, width: '', height: '' },
        email: { format: 'image/webp', quality: 60, width: 1024, height: '' },
        social: { format: 'image/jpeg', quality: 85, width: 1080, height: '' },
        thumbnail: { format: 'image/jpeg', quality: 70, width: 150, height: 150, unlink: true },
        hd: { format: 'image/jpeg', quality: 85, width: 1280, height: 720 },
        fhd: { format: 'image/jpeg', quality: 85, width: 1920, height: 1080 },
        '4k': { format: 'image/jpeg', quality: 90, width: 3840, height: 2160 },
    };

    // === Theme Toggle ===
    themeToggle.addEventListener('click', () => {
        const html = document.documentElement;
        const currentTheme = html.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        html.setAttribute('data-theme', newTheme);
        themeToggle.innerHTML = newTheme === 'dark' ? '<i class="ph ph-sun"></i>' : '<i class="ph ph-moon"></i>';
    });

    // === Drag and Drop Events ===
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        uploadZone.addEventListener(eventName, preventDefaults, false);
        document.body.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    ['dragenter', 'dragover'].forEach(eventName => {
        uploadZone.addEventListener(eventName, () => uploadZone.classList.add('dragover'), false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        uploadZone.addEventListener(eventName, () => uploadZone.classList.remove('dragover'), false);
    });

    uploadZone.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        const files = dt.files;
        handleFiles(files);
    });

    fileInput.addEventListener('change', function() {
        handleFiles(this.files);
        this.value = ''; // Reset input
    });

    // Clipboard Paste support
    document.addEventListener('paste', (e) => {
        const items = (e.clipboardData || e.originalEvent.clipboardData).items;
        const files = [];
        for (let item of items) {
            if (item.type.indexOf('image') === 0) {
                files.push(item.getAsFile());
            }
        }
        if (files.length > 0) handleFiles(files);
    });

    // === File Handling ===
    function handleFiles(files) {
        showToast(`Debug: Received ${files ? files.length : 0} files.`, 'info');
        try {
            const validFiles = Array.from(files).filter(file => {
                return file.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp)$/i.test(file.name);
            });
            
            if (validFiles.length === 0) {
                showToast(`Error: No valid images found.`, 'error');
                return;
            }

            if (filesData.length + validFiles.length > 20) {
                showToast('Maximum 20 images allowed at once.', 'warning');
                validFiles.splice(20 - filesData.length);
            }

            showToast(`Debug: Processing ${validFiles.length} valid images...`, 'info');

            uploadZone.style.display = 'none';
            galleryHeader.classList.remove('hidden');

            validFiles.forEach(file => {
                const id = Math.random().toString(36).substr(2, 9);
                const fileItem = {
                    id,
                    file,
                    originalSize: file.size,
                    status: 'pending' // pending, processing, done, error
                };
                filesData.push(fileItem);
                createImageCard(fileItem);
                
                // Read file for preview
                const reader = new FileReader();
                reader.onload = (e) => {
                    fileItem.originalDataUrl = e.target.result;
                    document.getElementById(`img-preview-${id}`).src = e.target.result;
                    
                    // Get original dimensions
                    const img = new Image();
                    img.onload = () => {
                        fileItem.originalWidth = img.width;
                        fileItem.originalHeight = img.height;
                        document.getElementById(`dims-${id}`).textContent = `${img.width} × ${img.height}`;
                    };
                    img.onerror = () => showToast(`Debug: Failed to parse image dimensions.`, 'error');
                    img.src = e.target.result;
                };
                reader.onerror = () => showToast(`Debug: FileReader failed to read file.`, 'error');
                reader.readAsDataURL(file);
            });

            updateGlobalStats();
        } catch (err) {
            showToast(`Debug Error: ${err.message}`, 'error');
            console.error(err);
        }
    }

    // === UI Generators ===
    function createImageCard(item) {
        const sizeMb = (item.file.size / (1024 * 1024)).toFixed(2);
        const html = `
            <div class="image-card glass-panel" id="card-${item.id}">
                <div class="card-actions">
                    <button class="card-btn compare" title="Compare Before/After" style="display:none;" id="btn-compare-${item.id}">
                        <i class="ph ph-arrows-left-right"></i>
                    </button>
                    <button class="card-btn delete" title="Remove">
                        <i class="ph ph-trash"></i>
                    </button>
                </div>
                <div class="card-image-wrapper">
                    <img id="img-preview-${item.id}" src="" alt="preview">
                </div>
                <div class="card-info">
                    <div class="file-name" title="${item.file.name}">${item.file.name}</div>
                    <div class="stats-row">
                        <span>Original: ${sizeMb} MB</span>
                        <span id="dims-${item.id}">...</span>
                    </div>
                    <div class="stats-row">
                        <span id="new-size-${item.id}">Pending...</span>
                        <span class="saved-badge" id="saved-badge-${item.id}" style="display:none;">0%</span>
                    </div>
                    <div class="progress-bar-container">
                        <div class="progress-bar" id="progress-${item.id}"></div>
                    </div>
                </div>
                <div class="card-footer">
                    <button class="btn secondary" id="btn-compress-${item.id}">
                        <i class="ph ph-arrows-in"></i> Compress
                    </button>
                    <button class="btn primary" disabled id="btn-dl-${item.id}">
                        <i class="ph ph-download-simple"></i> Download
                    </button>
                </div>
            </div>
        `;
        imageGrid.insertAdjacentHTML('beforeend', html);

        // Attach event listeners dynamically to avoid inline onclick issues
        document.getElementById(`btn-compress-${item.id}`).addEventListener('click', () => {
            if (typeof window.compressSingle === 'function') {
                window.compressSingle(item.id);
            }
        });

        document.getElementById(`btn-dl-${item.id}`).addEventListener('click', () => {
            if (typeof window.downloadSingle === 'function') {
                window.downloadSingle(item.id);
            }
        });

        document.getElementById(`btn-compare-${item.id}`).addEventListener('click', () => {
            if (typeof window.compareImage === 'function') {
                window.compareImage(item.id);
            }
        });

        document.querySelector(`#card-${item.id} .card-btn.delete`).addEventListener('click', () => {
            if (typeof window.removeImage === 'function') {
                window.removeImage(item.id);
            }
        });
    }

    // === Settings Handlers ===
    qualitySlider.addEventListener('input', (e) => {
        qualityValue.textContent = e.target.value;
        presetSelect.value = 'custom';
    });

    formatSelect.addEventListener('change', () => presetSelect.value = 'custom');

    presetSelect.addEventListener('change', (e) => {
        const p = presets[e.target.value];
        if (p) {
            formatSelect.value = p.format;
            qualitySlider.value = p.quality;
            qualityValue.textContent = p.quality;
            resizeWidth.value = p.width;
            resizeHeight.value = p.height;
            if (p.unlink) {
                maintainAspectRatio = false;
                linkDimensionsBtn.classList.remove('active');
            } else {
                maintainAspectRatio = true;
                linkDimensionsBtn.classList.add('active');
            }
        }
    });

    linkDimensionsBtn.addEventListener('click', () => {
        maintainAspectRatio = !maintainAspectRatio;
        linkDimensionsBtn.classList.toggle('active', maintainAspectRatio);
    });

    resizeWidth.addEventListener('input', () => {
        presetSelect.value = 'custom';
        if (maintainAspectRatio && filesData.length > 0 && resizeWidth.value) {
            // Auto calc height based on first image as estimate
            const item = filesData[0];
            if(item.originalWidth && item.originalHeight) {
                const ratio = item.originalHeight / item.originalWidth;
                resizeHeight.value = Math.round(resizeWidth.value * ratio);
            }
        }
    });

    resizeHeight.addEventListener('input', () => {
        presetSelect.value = 'custom';
        if (maintainAspectRatio && filesData.length > 0 && resizeHeight.value) {
            const item = filesData[0];
            if(item.originalWidth && item.originalHeight) {
                const ratio = item.originalWidth / item.originalHeight;
                resizeWidth.value = Math.round(resizeHeight.value * ratio);
            }
        }
    });

    // === Core Compression Engine ===
    window.compressSingle = async (id) => {
        console.log("Compress clicked for id:", id);
        const item = filesData.find(f => f.id === id);
        if (!item) {
            showToast('Item not found', 'error');
            return;
        }
        if (!item.originalDataUrl) {
            showToast('Image is still loading, please wait...', 'warning');
            return;
        }

        const btnCompress = document.getElementById(`btn-compress-${id}`);
        const progressBar = document.getElementById(`progress-${id}`);
        
        btnCompress.disabled = true;
        btnCompress.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Working...';
        progressBar.style.width = '30%';

        try {
            const compressedBlob = await processImage(item);
            
            item.compressedBlob = compressedBlob;
            item.status = 'done';
            
            // Update UI
            progressBar.style.width = '100%';
            setTimeout(() => { progressBar.style.width = '0'; }, 1000);
            
            const newSizeKb = (compressedBlob.size / 1024).toFixed(1);
            document.getElementById(`new-size-${id}`).textContent = `New: ${newSizeKb} KB`;
            
            const savedPercent = ((1 - (compressedBlob.size / item.originalSize)) * 100).toFixed(1);
            const badge = document.getElementById(`saved-badge-${id}`);
            badge.style.display = 'block';
            
            if (compressedBlob.size >= item.originalSize) {
                badge.textContent = `+${Math.abs(savedPercent)}% (Larger)`;
                badge.style.color = 'var(--danger-color)';
                badge.style.background = 'rgba(239, 68, 68, 0.2)';
            } else {
                badge.textContent = `-${savedPercent}%`;
                badge.style.color = 'var(--success-color)';
                badge.style.background = 'rgba(16, 185, 129, 0.2)';
            }

            document.getElementById(`btn-dl-${id}`).disabled = false;
            document.getElementById(`btn-compare-${id}`).style.display = 'flex';
            
            // Update preview to compressed version
            document.getElementById(`img-preview-${id}`).src = URL.createObjectURL(compressedBlob);
            
            btnCompress.innerHTML = '<i class="ph ph-arrows-in"></i> Re-compress';
            btnCompress.disabled = false;
            
            updateGlobalStats();
            checkAllDownloads();
            
        } catch (error) {
            console.error(error);
            showToast(`Error compressing ${item.file.name}`, 'error');
            btnCompress.innerHTML = '<i class="ph ph-arrows-in"></i> Retry';
            btnCompress.disabled = false;
            progressBar.style.background = 'var(--danger-color)';
        }
    };

    async function processImage(item) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                
                let width = img.width;
                let height = img.height;
                
                const targetW = parseInt(resizeWidth.value);
                const targetH = parseInt(resizeHeight.value);
                
                if (targetW || targetH) {
                    if (targetW && targetH && !maintainAspectRatio) {
                        width = targetW;
                        height = targetH;
                    } else if (targetW) {
                        width = targetW;
                        height = Math.round((img.height / img.width) * targetW);
                    } else if (targetH) {
                        height = targetH;
                        width = Math.round((img.width / img.height) * targetH);
                    }
                }

                canvas.width = width;
                canvas.height = height;
                
                // Draw image on canvas
                ctx.drawImage(img, 0, 0, width, height);
                
                const format = formatSelect.value;
                const quality = parseInt(qualitySlider.value) / 100;
                
                canvas.toBlob((blob) => {
                    if(blob) resolve(blob);
                    else reject(new Error('Canvas to Blob failed'));
                }, format, quality);
            };
            img.onerror = reject;
            img.src = item.originalDataUrl;
        });
    }

    // === Batch Operations ===
    compressAllBtn.addEventListener('click', async () => {
        const pending = filesData.filter(f => f.status !== 'done');
        if (pending.length === 0) {
            // Recompress all
            for(let item of filesData) {
                await window.compressSingle(item.id);
            }
        } else {
            for(let item of pending) {
                await window.compressSingle(item.id);
            }
        }
        showToast('Batch compression complete!', 'success');
    });

    clearAllBtn.addEventListener('click', () => {
        filesData = [];
        imageGrid.innerHTML = '';
        uploadZone.style.display = 'flex';
        galleryHeader.classList.add('hidden');
        updateGlobalStats();
    });

    window.removeImage = (id) => {
        filesData = filesData.filter(f => f.id !== id);
        document.getElementById(`card-${id}`).remove();
        updateGlobalStats();
        if (filesData.length === 0) {
            uploadZone.style.display = 'flex';
            galleryHeader.classList.add('hidden');
        }
        checkAllDownloads();
    };

    window.downloadSingle = (id) => {
        const item = filesData.find(f => f.id === id);
        if(!item || !item.compressedBlob) return;
        
        const url = URL.createObjectURL(item.compressedBlob);
        const a = document.createElement('a');
        a.href = url;
        
        // Change extension based on format
        const format = formatSelect.value;
        const ext = format === 'image/jpeg' ? '.jpg' : format === 'image/png' ? '.png' : '.webp';
        const newName = item.file.name.replace(/\.[^/.]+$/, "") + "-compressed" + ext;
        
        a.download = newName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    downloadZipBtn.addEventListener('click', async () => {
        if(typeof JSZip === 'undefined') {
            showToast('JSZip library not loaded.', 'error');
            return;
        }
        
        const zip = new JSZip();
        downloadZipBtn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Zipping...';
        
        const format = formatSelect.value;
        const ext = format === 'image/jpeg' ? '.jpg' : format === 'image/png' ? '.png' : '.webp';

        filesData.forEach(item => {
            if(item.compressedBlob) {
                const newName = item.file.name.replace(/\.[^/.]+$/, "") + "-compressed" + ext;
                zip.file(newName, item.compressedBlob);
            }
        });
        
        try {
            const content = await zip.generateAsync({type:"blob"});
            const url = URL.createObjectURL(content);
            const a = document.createElement('a');
            a.href = url;
            a.download = "compressed_images.zip";
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            showToast('ZIP downloaded successfully!', 'success');
        } catch (e) {
            showToast('Failed to create ZIP', 'error');
        } finally {
            downloadZipBtn.innerHTML = '<i class="ph ph-file-zip"></i> Download All (ZIP)';
        }
    });

    // === Utilities ===
    function updateGlobalStats() {
        imageCountSpan.textContent = filesData.length;
        
        let originalTotal = 0;
        let compressedTotal = 0;
        let doneCount = 0;

        filesData.forEach(f => {
            originalTotal += f.originalSize;
            if(f.compressedBlob) {
                compressedTotal += f.compressedBlob.size;
                doneCount++;
            } else {
                compressedTotal += f.originalSize; // Estimate if not compressed
            }
        });

        if (doneCount > 0) {
            const saved = originalTotal - compressedTotal;
            const percent = (saved / originalTotal) * 100;
            
            if (saved > 0) {
                globalSavedSize.textContent = `${(saved / (1024*1024)).toFixed(2)} MB`;
                globalSavedPercent.textContent = `${percent.toFixed(1)}%`;
                globalSavedSize.style.color = 'var(--success-color)';
            } else {
                globalSavedSize.textContent = '0 MB';
                globalSavedPercent.textContent = '0%';
                globalSavedSize.style.color = 'var(--text-secondary)';
            }
        } else {
            globalSavedSize.textContent = '0 MB';
            globalSavedPercent.textContent = '0%';
        }
    }

    function checkAllDownloads() {
        const allDone = filesData.length > 0 && filesData.every(f => f.status === 'done');
        downloadZipBtn.disabled = !allDone;
    }

    function showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        let icon = 'ph-info';
        if(type === 'success') icon = 'ph-check-circle';
        if(type === 'error') icon = 'ph-warning-circle';
        
        toast.innerHTML = `<i class="ph ${icon}"></i> <span>${message}</span>`;
        document.getElementById('toast-container').appendChild(toast);
        
        setTimeout(() => toast.classList.add('show'), 10);
        
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    // === Comparison Modal Logic ===
    window.compareImage = (id) => {
        const item = filesData.find(f => f.id === id);
        if(!item || !item.compressedBlob) return;
        
        compareBefore.src = item.originalDataUrl;
        compareAfter.src = URL.createObjectURL(item.compressedBlob);
        
        modal.classList.remove('hidden');
        resetComparisonSlider();
    };

    closeModalBtn.addEventListener('click', () => {
        modal.classList.add('hidden');
    });

    function resetComparisonSlider() {
        comparisonSlider.style.left = '50%';
        compareBefore.style.clipPath = 'inset(0 50% 0 0)';
    }

    // Comparison slider dragging logic
    comparisonSlider.addEventListener('mousedown', () => isDraggingSlider = true);
    document.addEventListener('mouseup', () => isDraggingSlider = false);
    
    // Also support touch
    comparisonSlider.addEventListener('touchstart', () => isDraggingSlider = true);
    document.addEventListener('touchend', () => isDraggingSlider = false);

    comparisonContainer.addEventListener('mousemove', (e) => handleSlide(e.clientX));
    comparisonContainer.addEventListener('touchmove', (e) => handleSlide(e.touches[0].clientX));

    function handleSlide(clientX) {
        if (!isDraggingSlider) return;
        const rect = comparisonContainer.getBoundingClientRect();
        let x = clientX - rect.left;
        
        // Boundaries
        if (x < 0) x = 0;
        if (x > rect.width) x = rect.width;
        
        const percent = (x / rect.width) * 100;
        comparisonSlider.style.left = `${percent}%`;
        compareBefore.style.clipPath = `inset(0 ${100 - percent}% 0 0)`;
    }
});
