function buildCloudPath(folder, filePath = '') {
  const extMatch = String(filePath).match(/(\.[^.\\/]+)$/);
  const ext = extMatch ? extMatch[1].toLowerCase() : '';
  return `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}${ext}`;
}

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const MAX_VIDEO_SIZE = 50 * 1024 * 1024;
const ALLOWED_IMAGE_EXTS = ['.jpg', '.jpeg', '.png', '.webp'];
const ALLOWED_VIDEO_EXTS = ['.mp4', '.mov'];

function getFileExt(filePath = '') {
  const extMatch = String(filePath).match(/(\.[^.\\/]+)$/);
  return extMatch ? extMatch[1].toLowerCase() : '';
}

function validateTempFile(item = {}, mediaKind = 'image') {
  const filePath = item.tempFilePath || '';
  const size = Number(item.size || 0);
  const ext = getFileExt(filePath);
  if (mediaKind === 'image') {
    if (!ALLOWED_IMAGE_EXTS.includes(ext)) {
      throw new Error('仅支持 jpg/png/webp 图片');
    }
    if (size > MAX_IMAGE_SIZE) {
      throw new Error('图片不能超过 10MB');
    }
    return;
  }
  if (!ALLOWED_VIDEO_EXTS.includes(ext)) {
    throw new Error('仅支持 mp4/mov 视频');
  }
  if (size > MAX_VIDEO_SIZE) {
    throw new Error('视频不能超过 50MB');
  }
}

function chooseMedia(options = {}) {
  const {
    count = 1,
    mediaType = ['image'],
    maxDuration = 60,
    sizeType = ['compressed'],
    sourceType = ['album', 'camera']
  } = options;

  return new Promise((resolve, reject) => {
    wx.chooseMedia({
      count,
      mediaType,
      maxDuration,
      sizeType,
      sourceType,
      success: resolve,
      fail: reject
    });
  });
}

function uploadSingleFile(filePath, cloudPath) {
  return new Promise((resolve, reject) => {
    wx.cloud.uploadFile({
      cloudPath,
      filePath,
      success: resolve,
      fail: reject
    });
  });
}

async function uploadFiles(tempFiles = [], folder = 'uploads', mediaKind = 'image') {
  const results = [];
  for (let index = 0; index < tempFiles.length; index += 1) {
    const item = tempFiles[index] || {};
    const filePath = item.tempFilePath;
    if (!filePath) {
      continue;
    }
    validateTempFile(item, mediaKind);
    wx.showLoading({ title: `上传中 ${index + 1}/${tempFiles.length}`, mask: true });
    const uploadResult = await uploadSingleFile(filePath, buildCloudPath(folder, filePath));
    results.push({
      fileID: uploadResult.fileID,
      tempFilePath: filePath,
      thumbTempFilePath: item.thumbTempFilePath || '',
      size: item.size || 0,
      duration: item.duration || 0,
      width: item.width || 0,
      height: item.height || 0
    });
  }
  wx.hideLoading();
  return results;
}

function removeCloudFile(fileList = []) {
  const fileListValue = (Array.isArray(fileList) ? fileList : [fileList]).filter(Boolean);
  if (!fileListValue.length) {
    return Promise.resolve({ fileList: [] });
  }
  return new Promise((resolve, reject) => {
    wx.cloud.deleteFile({
      fileList: fileListValue,
      success: resolve,
      fail: reject,
    });
  });
}

async function chooseAndUploadImages(options = {}) {
  const { count = 9, folder = 'media/images' } = options;
  const result = await chooseMedia({
    count,
    mediaType: ['image']
  });
  return uploadFiles(result.tempFiles || [], folder, 'image');
}

async function chooseAndUploadVideo(options = {}) {
  const { folder = 'media/videos', maxDuration = 60 } = options;
  const result = await chooseMedia({
    count: 1,
    mediaType: ['video'],
    maxDuration
  });
  const uploaded = await uploadFiles(result.tempFiles || [], folder, 'video');
  return uploaded[0] || null;
}

module.exports = {
  chooseAndUploadImages,
  chooseAndUploadVideo,
  removeCloudFile
};
