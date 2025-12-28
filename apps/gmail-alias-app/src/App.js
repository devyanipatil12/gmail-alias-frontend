import React, { useState, useEffect } from 'react';
import ViewPage from './viewPage';
import GmailAuthSection from './components/GmailAuthSection';
import AliasManager from './components/AliasManager';
import RecipeList from './components/RecipeList';
import RecipeConfigurator from './components/RecipeConfigurator';
import TestEmailSection from './components/TestEmailSection';
import mondaySdk from 'monday-sdk-js';
import './App.css';

const App = () => {
  const [fontCol, setFontCol] = useState('#323338');
  const [bgCol, setBgCol] = useState('#ffffff');
  const [isViewOnly, setIsViewOnly] = useState(false);
  const [userId, setUserId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('auth');
  const [gmailConnected, setGmailConnected] = useState(false);
  const [recipeRefreshKey, setRecipeRefreshKey] = useState(0);
  
  const monday = mondaySdk();
  
  const handleRecipeCreated = () => {
    // Trigger RecipeList refresh by updating key
    setRecipeRefreshKey(prev => prev + 1);
  };
  monday.setApiVersion("2023-10");

  const updateTheme = (theme) => {
    if (theme === "light") {
      setBgCol("#ffffff");
      setFontCol("#323338");
    } else if (theme === "dark") {
      setBgCol("#181b34");
      setFontCol("#ffffff");
    } else if (theme === "black") {
      setBgCol("#111111");
      setFontCol("#ffffff");
    }
  };

  useEffect(() => {
    // Set default userId immediately for testing outside monday.com
    setUserId('test123');
    setIsViewOnly(false);
    updateTheme('light');
    
    // Try to fetch initial context from monday.com
    monday.get('context').then(res => {
      console.log('Monday context:', res.data);

      // Check if user is view-only
      const viewOnly = res.data?.user?.isViewOnly;
      setIsViewOnly(viewOnly || false);
      console.log("The isViewOnly parameter is set to ", viewOnly);

      // Get user ID
      const userIdFromContext = res.data?.user?.id;
      if (userIdFromContext) {
        setUserId(userIdFromContext.toString());
        console.log("User ID:", userIdFromContext);
      }

      // Get theme
      const col = res.data?.['theme'];
      console.log("Initial theme: ", col);
      if (col) {
        updateTheme(col);
      }

      setLoading(false);
    }).catch(err => {
      console.log("Running outside monday.com context - using test mode");
      // Already set defaults above, just mark as loaded
      setLoading(false);
    });

    // Listen for theme changes
    const unsubscribe = monday.listen('context', res => {
      const updatedTheme = res.data['theme'];
      console.log("Updated theme: ", updatedTheme);
      updateTheme(updatedTheme);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div style={{ 
        backgroundColor: bgCol, 
        color: fontCol,
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div style={{ textAlign: 'center' }}>
          <i className="fas fa-spinner fa-spin fa-3x" />
          <div style={{ marginTop: '16px', fontSize: '18px' }}>
            Loading Gmail Alias App...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: bgCol, minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ 
        padding: '16px 24px',
        borderBottom: `1px solid ${fontCol}22`,
        backgroundColor: bgCol
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <i 
            className="fas fa-envelope" 
            style={{ 
              fontSize: '32px', 
              color: '#0073ea' 
            }}
          />
          <div>
            <div style={{ 
              fontSize: '18px', 
              fontWeight: 'bold', 
              color: fontCol 
            }}>
              Gmail Alias Email Automation
            </div>
            <div style={{ 
              fontSize: '12px', 
              color: fontCol, 
              opacity: 0.7 
            }}>
              Send automated emails from Gmail aliases
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      {isViewOnly ? (
        <ViewPage fontCol={fontCol} bgCol={bgCol} />
      ) : userId ? (
        <div style={{ padding: '24px' }}>
          {/* Tabs */}
          <div style={{ 
            display: 'flex', 
            gap: '8px', 
            marginBottom: '24px',
            borderBottom: `1px solid ${fontCol}22`
          }}>
            <button
              onClick={() => setActiveTab('auth')}
              style={{
                padding: '12px 24px',
                border: 'none',
                background: 'transparent',
                color: activeTab === 'auth' ? '#0073ea' : fontCol,
                borderBottom: activeTab === 'auth' ? '2px solid #0073ea' : '2px solid transparent',
                cursor: 'pointer',
                fontWeight: activeTab === 'auth' ? '600' : '400',
                opacity: activeTab === 'auth' ? 1 : 0.7
              }}
            >
              <i className="fas fa-link" style={{ marginRight: '8px' }} />
              Gmail Connection
            </button>
            <button
              onClick={() => setActiveTab('aliases')}
              style={{
                padding: '12px 24px',
                border: 'none',
                background: 'transparent',
                color: activeTab === 'aliases' ? '#0073ea' : fontCol,
                borderBottom: activeTab === 'aliases' ? '2px solid #0073ea' : '2px solid transparent',
                cursor: 'pointer',
                fontWeight: activeTab === 'aliases' ? '600' : '400',
                opacity: activeTab === 'aliases' ? 1 : 0.7
              }}
            >
              <i className="fas fa-at" style={{ marginRight: '8px' }} />
              Aliases
            </button>
            <button
              onClick={() => setActiveTab('recipes')}
              style={{
                padding: '12px 24px',
                border: 'none',
                background: 'transparent',
                color: activeTab === 'recipes' ? '#0073ea' : fontCol,
                borderBottom: activeTab === 'recipes' ? '2px solid #0073ea' : '2px solid transparent',
                cursor: 'pointer',
                fontWeight: activeTab === 'recipes' ? '600' : '400',
                opacity: activeTab === 'recipes' ? 1 : 0.7
              }}
            >
              <i className="fas fa-cog" style={{ marginRight: '8px' }} />
              Integration Recipes
            </button>
            <button
              onClick={() => setActiveTab('test')}
              style={{
                padding: '12px 24px',
                border: 'none',
                background: 'transparent',
                color: activeTab === 'test' ? '#0073ea' : fontCol,
                borderBottom: activeTab === 'test' ? '2px solid #0073ea' : '2px solid transparent',
                cursor: 'pointer',
                fontWeight: activeTab === 'test' ? '600' : '400',
                opacity: activeTab === 'test' ? 1 : 0.7
              }}
            >
              <i className="fas fa-flask" style={{ marginRight: '8px' }} />
              Tests / Debug
            </button>
          </div>

          {/* Tab Content */}
          {activeTab === 'auth' && (
            <GmailAuthSection 
              userId={userId}
              fontCol={fontCol}
              bgCol={bgCol}
              onConnectionChange={setGmailConnected}
            />
          )}
          {activeTab === 'aliases' && (
            <AliasManager 
              userId={userId}
              fontCol={fontCol}
              bgCol={bgCol}
              gmailConnected={gmailConnected}
            />
          )}
          {activeTab === 'recipes' && (
            <div>
              <RecipeList 
                key={recipeRefreshKey}
                userId={userId}
                fontCol={fontCol}
                bgCol={bgCol}
              />
              <div style={{ marginTop: '24px' }}>
                <RecipeConfigurator 
                  userId={userId}
                  fontCol={fontCol}
                  bgCol={bgCol}
                  onRecipeCreated={handleRecipeCreated}
                />
              </div>
            </div>
          )}
          {activeTab === 'test' && (
            <TestEmailSection 
              userId={userId}
              fontCol={fontCol}
              bgCol={bgCol}
            />
          )}
        </div>
      ) : (
        <div style={{ 
          padding: '40px', 
          textAlign: 'center',
          color: fontCol
        }}>
          <i className="fas fa-exclamation-triangle fa-2x" style={{ marginBottom: '16px' }} />
          <div>Unable to get user information. Please reload the app.</div>
        </div>
      )}
    </div>
  );
};

export default App;

