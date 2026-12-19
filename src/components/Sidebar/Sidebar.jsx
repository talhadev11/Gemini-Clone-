
import React, { useContext, useState } from 'react'
import './Sidebar.css'
import { assets } from '../../assets/assets'
import { Context } from '../../context/context'

const isPhone = () =>
  typeof window !== 'undefined' && window.matchMedia('(max-width: 600px)').matches

const Sidebar = () => {
  const [extended, setExtended] = useState(false)
  const { chats, currentId, openChat, newChat, deleteChat, clearHistory } = useContext(Context)

  // Phone par chat ya New Chat dabane ke baad sidebar khud band ho jaye
  const closeOnPhone = () => {
    if (isPhone()) setExtended(false)
  }

  return (
    <>
      {extended
        ? <div className="sidebar-backdrop" onClick={() => setExtended(false)}></div>
        : null}
      <div className={extended ? "sidebar open" : "sidebar"}>
        <div className="top">
          <img onClick={() => setExtended(prev => !prev)} className='menu' src={assets.menu_icon} alt="menu" />
          <div
            onClick={() => {
              newChat()
              closeOnPhone()
            }}
            className="new-chat"
          >
            <img src={assets.plus_icon} alt="" />
            {extended ? <p>New Chat</p> : null}
          </div>
          {extended
            ? <div className="recent">
              <div className="recent-header">
                <p className="recent-title">Recent</p>
                {chats.length > 0
                  ? <span className="clear-all" onClick={() => clearHistory()}>Clear all</span>
                  : null}
              </div>
              {chats.map((chat) => {
                return (
                  <div
                    key={chat.id}
                    onClick={() => {
                      openChat(chat.id)
                      closeOnPhone()
                    }}
                    className={chat.id === currentId ? "recent-entry active" : "recent-entry"}
                    title={chat.title}
                  >
                    <img src={assets.message_icon} alt="" />
                    <p>{chat.title}</p>
                    <span
                      className="delete-btn"
                      title="Delete"
                      onClick={(e) => {
                        e.stopPropagation()
                        deleteChat(chat.id)
                      }}
                    >
                      ✕
                    </span>
                  </div>
                )
              })}
            </div>
            : null
          }
        </div>
        <div className="bottom">
          <div className="bottom-item recent-entry">
            <img src={assets.question_icon} alt="" />
            {extended ? <p>Help</p> : null}
          </div>
          <div className="bottom-item recent-entry">
            <img src={assets.history_icon} alt="" />
            {extended ? <p>Activity</p> : null}
          </div>
          <div className="bottom-item recent-entry">
            <img src={assets.setting_icon} alt="" />
            {extended ? <p>Settings</p> : null}
          </div>
        </div>
      </div>
    </>
  )
}

export default Sidebar