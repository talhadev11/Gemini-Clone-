
import React, { useContext, useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import './Main.css'
import { assets } from '../../assets/assets'
import { Context } from '../../context/context'


const loadTheme = () => {
  try {
    return localStorage.getItem('gemini-theme') || 'light'
  } catch (error) {
    return 'light'
  }
}


const stripMarkdown = (text) =>
  text
    .replace(/```[a-zA-Z]*\n?/g, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[*-]\s+/gm, '• ')

const MAX_IMAGE_MB = 4

const Main = () => {
  const {
    onSent, regenerate, showResult, loading, messages,
    setInput, input, image, setImage,
  } = useContext(Context)
  const resultRef = useRef(null)
  const fileInputRef = useRef(null)
  const [copiedIndex, setCopiedIndex] = useState(null)
  const [theme, setTheme] = useState(loadTheme)

  
  useEffect(() => {
    if (resultRef.current) {
      resultRef.current.scrollTop = resultRef.current.scrollHeight
    }
  }, [messages])

 
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    try {
      localStorage.setItem('gemini-theme', theme)
    } catch (error) {
      console.warn('Theme save nahi hui:', error)
    }
  }, [theme])

 
  const handleCopy = async (rawText, index) => {
    try {
      await navigator.clipboard.writeText(stripMarkdown(rawText))
      setCopiedIndex(index)
      setTimeout(() => setCopiedIndex(null), 1500)
    } catch (error) {
      console.warn('Copy nahi hua:', error)
    }
  }

  
  const handleFile = (e) => {
    const file = e.target.files && e.target.files[0]
    e.target.value = '' // taake wahi tasveer dobara chun sako
    if (!file) return

    if (!file.type.startsWith('image/')) {
      alert('Sirf tasveer (image) chuno.')
      return
    }
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      alert(`Tasveer ${MAX_IMAGE_MB}MB se choti honi chahiye.`)
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      const result = String(reader.result)
      setImage({ mimeType: file.type, data: result.split(',')[1] })
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className='main'>
      <div className="nav">
        <p>Gemini</p>
        <div className="nav-right">
          <button
            className="theme-btn"
            title="Dark / Light mode"
            onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
          <img src={assets.user_icon} alt="" />
        </div>
      </div>
      <div className="main-container">

        {!showResult
          ? <>
            <div className="greet">
              <p><span>Hello, Dev</span></p>
              <p>How Can I Help You Today?</p>
            </div>
            <div className="cards">
              <div
                className="card"
                onClick={() => onSent("Suggest beautiful places to see on an upcoming road trip")}
              >
                <p>Suggest beautiful places to see on an upcoming road trip</p>
                <img src={assets.compass_icon} alt="" />
              </div>
              <div
                className="card"
                onClick={() => onSent("Briefly summarize this concept: urban planning")}
              >
                <p>Briefly summarize this concept: urban planning</p>
                <img src={assets.bulb_icon} alt="" />
              </div>
              <div
                className="card"
                onClick={() => onSent("Brainstorm team bonding activities for our work retreat")}
              >
                <p>Brainstorm team bonding activities for our work retreat</p>
                <img src={assets.message_icon} alt="" />
              </div>
              <div
                className="card"
                onClick={() => onSent("Improve the readability of the following code")}
              >
                <p>Improve the readability of the following code</p>
                <img src={assets.code_icon} alt="" />
              </div>
            </div>
          </>
          : <div className='result' ref={resultRef}>
            {messages.map((m, index) => {
              const isLast = index === messages.length - 1
              return (
                <div key={index}>
                  <div className="result-title">
                    <img src={assets.user_icon} alt="" />
                    <p>{m.question}</p>
                  </div>
                  {m.image
                    ? <div className="upload-wrap">
                      <img
                        className="uploaded-img"
                        src={`data:${m.image.mimeType};base64,${m.image.data}`}
                        alt="upload"
                      />
                    </div>
                    : m.hadImage
                      ? <p className="upload-note">🖼️ Is sawal ke saath tasveer bheji gayi thi</p>
                      : null}
                  <div className="result-data">
                    <img src={assets.gemini_icon} alt="" />
                    {loading && isLast
                      ? <div className='loader'>
                        <hr />
                        <hr />
                        <hr />
                      </div>
                      : <div className="answer-box">
                        <div className="markdown">
                          <ReactMarkdown>{m.answer}</ReactMarkdown>
                        </div>
                        {m.answer
                          ? <div className="answer-actions">
                            <button
                              className="copy-btn"
                              onClick={() => handleCopy(m.answer, index)}
                            >
                              {copiedIndex === index ? 'Copied' : 'Copy'}
                            </button>
                            {isLast
                              ? <button
                                className="copy-btn"
                                onClick={() => regenerate()}
                              >
                                Regenerate
                              </button>
                              : null}
                          </div>
                          : null}
                      </div>
                    }
                  </div>
                </div>
              )
            })}
          </div>
        }

        <div className="main-bottom">
          <div className={image ? "search-box has-image" : "search-box"}>
            {image
              ? <div className="image-preview">
                <img
                  src={`data:${image.mimeType};base64,${image.data}`}
                  alt="preview"
                />
                <span
                  className="remove-image"
                  title="Hata do"
                  onClick={() => setImage(null)}
                >
                  ✕
                </span>
              </div>
              : null}
            <div className="search-row">
              <input
                onChange={(e) => setInput(e.target.value)}
                value={input}
                onKeyDown={(e) => e.key === 'Enter' && onSent()}
                type="text"
                placeholder='Enter a prompt here'
              />
              <div className="search-icons">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFile}
                  style={{ display: 'none' }}
                />
                <img
                  onClick={() => fileInputRef.current && fileInputRef.current.click()}
                  src={assets.gallery_icon}
                  alt=""
                />
                <img src={assets.mic_icon} alt="" />
                <img onClick={() => onSent()} src={assets.send_icon} alt="" />
              </div>
            </div>
          </div>
          <p className="bottom-info">
            Gemini may display inaccurate info,including about people, so double-check its responses. Your privacy and Gemini Apps
          </p>
        </div>
      </div>
    </div>
  )
}

export default Main