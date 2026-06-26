import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { resumeAPI } from '../services/api';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { toast } from '../components/ui/Toast';

export default function ResumePage() {
  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    resumeAPI.getMy()
      .then(res => setResume(res.data.resume))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleUpload = async (file) => {
    if (!file || file.type !== 'application/pdf') {
      toast.error('Only PDF files are supported.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File must be under 5MB.');
      return;
    }

    const formData = new FormData();
    formData.append('resume', file);
    setUploading(true);
    try {
      const res = await resumeAPI.upload(formData);
      setResume(res.data.resume);
      toast.success('Resume parsed successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleUpload(e.dataTransfer.files[0]);
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Resume Analyzer</h1>
        <p className="text-gray-400 mt-1">Upload your PDF resume for AI-powered extraction and analysis</p>
      </div>

      {/* Upload Area */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileRef.current?.click()}
        className={`relative border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all duration-200 ${dragOver ? 'border-primary-500 bg-primary-500/10' : 'border-white/20 hover:border-primary-500/50 hover:bg-white/5'}`}
      >
        <input ref={fileRef} type="file" accept=".pdf" className="hidden" onChange={e => handleUpload(e.target.files[0])} />
        {uploading ? (
          <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 border-3 border-primary-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-white font-semibold">Parsing your resume with AI...</p>
          </div>
        ) : (
          <>
            <div className="text-6xl mb-4">📄</div>
            <h3 className="text-xl font-bold text-white mb-2">Drop your resume here</h3>
            <p className="text-gray-400">or click to browse · PDF only · Max 5MB</p>
            <button className="btn-primary mt-6 text-sm py-2" onClick={e => { e.stopPropagation(); fileRef.current?.click(); }}>
              Choose File
            </button>
          </>
        )}
      </div>

      {/* Parsed Data */}
      {resume && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-white">Extracted Information</h2>
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400">From: {resume.fileName}</span>
              <span className="badge bg-green-500/20 text-green-400 border border-green-500/30">✓ Parsed</span>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Basic Info */}
            <Card>
              <h3 className="font-bold text-primary-400 mb-4">👤 Personal Information</h3>
              <div className="space-y-2">
                {[
                  ['Name', resume.parsedData?.name],
                  ['Email', resume.parsedData?.email],
                  ['Phone', resume.parsedData?.phone]
                ].map(([label, value]) => value && (
                  <div key={label} className="flex gap-2">
                    <span className="text-gray-500 text-sm w-16 shrink-0">{label}:</span>
                    <span className="text-white text-sm">{value}</span>
                  </div>
                ))}
              </div>
              {resume.parsedData?.summary && (
                <div className="mt-4 pt-4 border-t border-white/10">
                  <p className="text-sm text-gray-400">{resume.parsedData.summary}</p>
                </div>
              )}
            </Card>

            {/* Skills */}
            <Card>
              <h3 className="font-bold text-primary-400 mb-4">💡 Skills ({resume.parsedData?.skills?.length || 0})</h3>
              <div className="flex flex-wrap gap-2">
                {resume.parsedData?.skills?.map(skill => (
                  <span key={skill} className="text-xs bg-primary-500/20 text-primary-300 border border-primary-500/30 px-2.5 py-1 rounded-full">{skill}</span>
                ))}
                {(!resume.parsedData?.skills?.length) && <p className="text-gray-500 text-sm">No skills extracted</p>}
              </div>
            </Card>

            {/* Education */}
            {resume.parsedData?.education?.length > 0 && (
              <Card>
                <h3 className="font-bold text-primary-400 mb-4">🎓 Education</h3>
                <div className="space-y-3">
                  {resume.parsedData.education.map((edu, i) => (
                    <div key={i} className="border-l-2 border-primary-500/40 pl-3">
                      <p className="text-white text-sm font-medium">{edu.degree}</p>
                      <p className="text-gray-400 text-xs">{edu.institution}</p>
                      {edu.year && <p className="text-gray-500 text-xs">{edu.year}</p>}
                      {edu.gpa && <p className="text-gray-500 text-xs">GPA: {edu.gpa}</p>}
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* Experience */}
            {resume.parsedData?.experience?.length > 0 && (
              <Card>
                <h3 className="font-bold text-primary-400 mb-4">💼 Experience</h3>
                <div className="space-y-3">
                  {resume.parsedData.experience.map((exp, i) => (
                    <div key={i} className="border-l-2 border-purple-500/40 pl-3">
                      <p className="text-white text-sm font-medium">{exp.title}</p>
                      <p className="text-gray-400 text-xs">{exp.company}</p>
                      {exp.duration && <p className="text-gray-500 text-xs">{exp.duration}</p>}
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* Projects */}
            {resume.parsedData?.projects?.length > 0 && (
              <Card>
                <h3 className="font-bold text-primary-400 mb-4">🚀 Projects</h3>
                <div className="space-y-3">
                  {resume.parsedData.projects.map((proj, i) => (
                    <div key={i} className="border-l-2 border-green-500/40 pl-3">
                      <p className="text-white text-sm font-medium">{proj.name}</p>
                      {proj.description && <p className="text-gray-400 text-xs">{proj.description}</p>}
                      {proj.technologies?.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {proj.technologies.slice(0, 4).map(t => (
                            <span key={t} className="text-xs bg-white/5 text-gray-400 px-1.5 py-0.5 rounded">{t}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* Certifications */}
            {resume.parsedData?.certifications?.length > 0 && (
              <Card>
                <h3 className="font-bold text-primary-400 mb-4">🏆 Certifications</h3>
                <ul className="space-y-2">
                  {resume.parsedData.certifications.map((cert, i) => (
                    <li key={i} className="text-sm text-gray-300 flex items-center gap-2">
                      <span className="text-primary-400">✓</span> {cert}
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
}
