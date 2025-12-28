"use client";

import { useState, useEffect, useRef, useTransition, useCallback } from "react";
import * as CryptoJS from 'crypto-js';
import { Stethoscope, Plus, Trash2, X, Sparkles, Loader2, Save, Upload, Lock, Printer, FileJson, FileKey, FilePlus } from "lucide-react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { generateMedicalRecord, type GenerateMedicalRecordInput } from "@/ai/flows/generate-medical-record";

type Item = {
  id: string;
  title: string;
  content: string;
};
type TabData = {
  title: string;
  description: string;
  items: Item[];
};
type GeneratedRecord = {
  markdown: string;
};
type TabsState = {
  [key: string]: TabData;
};

const initialTabsState: TabsState = {
  '1': {
    title: 'Patient Information',
    description: 'Basic patient details, history, and initial assessment.',
    items: [],
  },
};

export default function MedicalRecordEditor() {
  const [tabs, setTabs] = useState<TabsState>(initialTabsState);
  const [generatedRecord, setGeneratedRecord] = useState<GeneratedRecord | null>(null);
  const [activeTab, setActiveTab] = useState<string>('1');
  const [nextTabId, setNextTabId] = useState(2);
  const [password, setPassword] = useState('');
  const [newItem, setNewItem] = useState({ title: '', content: '' });

  const [isAiPending, startAiTransition] = useTransition();
  const { toast } = useToast();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const encryptedFileInputRef = useRef<HTMLInputElement>(null);

  const handleNewDocument = () => {
    setTabs(initialTabsState);
    setGeneratedRecord(null);
    setActiveTab('1');
    setNextTabId(2);
    setPassword('');
    setNewItem({ title: '', content: '' });
    toast({ title: 'New Document', description: 'The editor has been cleared for a new record.' });
  };
  
  const handleAddTab = () => {
    const newTabId = String(nextTabId);
    setTabs(prev => ({
      ...prev,
      [newTabId]: { title: `Tab ${newTabId}`, description: '', items: [] },
    }));
    setNextTabId(prev => prev + 1);
    setActiveTab(newTabId);
  };

  const handleRemoveTab = (tabId: string) => {
    setTabs(prev => {
      const newTabs = { ...prev };
      delete newTabs[tabId];
      return newTabs;
    });

    if (activeTab === tabId) {
      const remainingTabIds = Object.keys(tabs).filter(id => id !== tabId);
      if (remainingTabIds.length > 0) {
        setActiveTab(remainingTabIds[0]);
      } else {
        // If all tabs are deleted, create a new one
        handleAddTab();
      }
    }
  };

  const updateTabInfo = (tabId: string, field: 'title' | 'description', value: string) => {
    setTabs(prev => ({
      ...prev,
      [tabId]: { ...prev[tabId], [field]: value },
    }));
  };

  const handleAddNewItem = (tabId: string) => {
    if (newItem.title.trim() || newItem.content.trim()) {
      setTabs(prev => ({
        ...prev,
        [tabId]: {
          ...prev[tabId],
          items: [...prev[tabId].items, { id: crypto.randomUUID(), ...newItem }],
        },
      }));
      setNewItem({ title: '', content: '' });
    }
  };

  const handleUpdateItem = (tabId: string, itemId: string, field: 'title' | 'content', value: string) => {
    setTabs(prev => ({
      ...prev,
      [tabId]: {
        ...prev[tabId],
        items: prev[tabId].items.map(item =>
          item.id === itemId ? { ...item, [field]: value } : item
        ),
      },
    }));
  };

  const handleRemoveItem = (tabId: string, itemId: string) => {
    setTabs(prev => ({
      ...prev,
      [tabId]: {
        ...prev[tabId],
        items: prev[tabId].items.filter(item => item.id !== itemId),
      },
    }));
  };

  const handleSave = (encrypted = false) => {
    if (encrypted && !password) {
      toast({ variant: 'destructive', title: 'Error', description: 'Password is required for encryption.' });
      return;
    }
    const json = JSON.stringify(tabs);
    const dataToSave = encrypted ? CryptoJS.AES.encrypt(json, password).toString() : json;
    const blob = new Blob([dataToSave], { type: encrypted ? 'text/plain' : 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = encrypted ? 'record.encrypted.json' : 'record.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast({ title: 'Success', description: `Record saved ${encrypted ? 'with encryption' : 'successfully'}.` });
  };

  const handleFileLoad = (event: React.ChangeEvent<HTMLInputElement>, encrypted = false) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (encrypted && !password) {
      toast({ variant: 'destructive', title: 'Error', description: 'Password is required to load an encrypted file.' });
      if (event.target) event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = e => {
      try {
        const content = e.target?.result as string;
        let json;
        if (encrypted) {
          const bytes = CryptoJS.AES.decrypt(content, password);
          json = bytes.toString(CryptoJS.enc.Utf8);
          if (!json) {
            throw new Error("Decryption failed. Check password or file format.");
          }
        } else {
          json = content;
        }

        if (!json) throw new Error("File is empty.");

        const loadedTabs = JSON.parse(json);
        setTabs(loadedTabs);
        const tabIds = Object.keys(loadedTabs).map(Number).filter(id => !isNaN(id));
        setNextTabId(tabIds.length > 0 ? Math.max(...tabIds) + 1 : 1);
        setActiveTab(Object.keys(loadedTabs)[0] || '1');
        toast({ title: 'Success', description: 'Record loaded successfully.' });
      } catch (error) {
        console.error(error);
        const errorMessage = error instanceof Error ? error.message : 'Failed to load file. Check password or file format.';
        toast({ variant: 'destructive', title: 'Error', description: errorMessage });
      } finally {
        if (event.target) event.target.value = "";
      }
    };
    reader.readAsText(file);
  };

  const handleGenerateRecord = () => {
    startAiTransition(async () => {
      try {
        const result = await generateMedicalRecord(tabs as GenerateMedicalRecordInput);
        setGeneratedRecord({ markdown: result.record });
        setActiveTab('generated_record');
        toast({ title: "Success", description: "AI medical record generated." });
      } catch (error) {
        console.error(error);
        toast({ variant: "destructive", title: "Error", description: "Failed to generate AI record." });
      }
    });
  };

  const openPrintWindow = (content: string, title: string) => {
    const printWindow = window.open('', '', 'height=800,width=1000');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>${title}</title>
            <style>
              body { font-family: 'Inter', sans-serif; line-height: 1.6; padding: 2rem; }
              h1, h2, h3 { color: #333; }
              h1 { font-size: 2em; border-bottom: 2px solid #eee; padding-bottom: 10px; margin-bottom: 20px; }
              h2 { font-size: 1.5em; color: #3F51B5; margin-top: 2rem; }
              h3 { font-size: 1.2em; color: #009688; margin-top: 1.5rem; font-weight: 500;}
              p { margin-bottom: 1rem; }
              .page-break { page-break-before: always; }
              @media print {
                body { padding: 1rem; }
              }
            </style>
          </head>
          <body>${content}</body>
        </html>
      `);
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
      printWindow.close();
    }
  };

  const handlePrintActiveTab = () => {
    const tabData = activeTab === 'generated_record' 
      ? { title: 'Generated Record', description: '', items: [{id: '1', title: '', content: generatedRecord?.markdown || ''}] }
      : tabs[activeTab];
    if (!tabData) return;
    
    let printContent;
    if (activeTab === 'generated_record') {
        printContent = `<h1>${tabData.title}</h1><pre style="white-space: pre-wrap; font-family: inherit; font-size: inherit;">${tabData.items[0].content}</pre>`;
    } else {
        printContent = `
          <h1>${tabData.title}</h1>
          ${tabData.description ? `<p>${tabData.description}</p>` : ''}
          ${tabData.items.map(item => `<h3>${item.title}</h3><p>${item.content.replace(/\n/g, '<br>')}</p>`).join('')}
        `;
    }
    
    openPrintWindow(printContent, `Print - ${tabData.title}`);
  };

  const handlePrintAll = () => {
    const allContent = Object.values(tabs).map((tab, index) => `
      <div ${index > 0 ? 'class="page-break"' : ''}>
        <h2>${tab.title}</h2>
        ${tab.description ? `<p>${tab.description}</p>` : ''}
        ${tab.items.map(item => `<h3>${item.title}</h3><p>${item.content.replace(/\n/g, '<br>')}</p>`).join('')}
      </div>
    `).join('');
    openPrintWindow(allContent, 'Print All Records');
  };

  return (
    <div className="flex flex-col h-screen max-h-screen p-4 md:p-6 lg:p-8 gap-4">
      <header className="flex items-center gap-3">
        <Stethoscope className="h-8 w-8 text-primary" />
        <h1 className="text-2xl md:text-3xl font-bold text-foreground">Universal Medical Record</h1>
      </header>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-grow flex flex-col min-h-0">
        <div className="flex items-center border-b">
          <TabsList className="h-auto bg-transparent p-0 border-0 rounded-none">
            {Object.keys(tabs).map(tabId => (
              <TabsTrigger key={tabId} value={tabId} className="relative group data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none transition-all duration-300">
                {tabs[tabId].title}
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <div className="absolute top-1 right-1 p-0.5 rounded-full bg-muted/50 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">
                      <X className="h-3 w-3" />
                    </div>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                      <AlertDialogDescription>This will permanently delete the tab "{tabs[tabId].title}".</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={() => handleRemoveTab(tabId)}>Delete</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </TabsTrigger>
            ))}
             {generatedRecord && (
              <TabsTrigger value="generated_record" className="data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-accent rounded-none transition-all duration-300">
                <Sparkles className="mr-2 h-4 w-4 text-accent"/>
                Generated Record
              </TabsTrigger>
            )}
          </TabsList>
          <Button variant="ghost" size="icon" onClick={handleAddTab} className="ml-2">
            <Plus className="h-5 w-5" />
          </Button>
        </div>

        <div className="flex-grow overflow-auto mt-4">
          {Object.keys(tabs).map(tabId => (
            <TabsContent key={tabId} value={tabId} className="h-full m-0">
              <ScrollArea className="h-full pr-4">
                <div className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Tab Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <Input placeholder="Tab Title" value={tabs[tabId].title} onChange={e => updateTabInfo(tabId, 'title', e.target.value)} />
                      <Textarea placeholder="Tab Description" value={tabs[tabId].description} onChange={e => updateTabInfo(tabId, 'description', e.target.value)} />
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>New Item</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <Input placeholder="Item Title" value={newItem.title} onChange={e => setNewItem(prev => ({ ...prev, title: e.target.value }))} />
                      <Textarea placeholder="Item Content" value={newItem.content} onChange={e => setNewItem(prev => ({ ...prev, content: e.target.value }))} />
                      <Button onClick={() => handleAddNewItem(tabId)}><Plus className="mr-2"/> Add Item</Button>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Items ({tabs[tabId].items.length})</CardTitle>
                      <CardDescription>All items for this tab.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {tabs[tabId].items.length === 0 && <p className="text-muted-foreground text-sm">No items added yet.</p>}
                      {tabs[tabId].items.map((item) => (
                        <Card key={item.id} className="p-4 space-y-2 relative group/item">
                          <Input value={item.title} onChange={e => handleUpdateItem(tabId, item.id, 'title', e.target.value)} placeholder="Item Title"/>
                          <Textarea value={item.content} onChange={e => handleUpdateItem(tabId, item.id, 'content', e.target.value)} placeholder="Item Content"/>
                          <Button variant="ghost" size="icon" className="absolute top-2 right-2 opacity-0 group-hover/item:opacity-100" onClick={() => handleRemoveItem(tabId, item.id)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </Card>
                      ))}
                    </CardContent>
                  </Card>
                </div>
              </ScrollArea>
            </TabsContent>
          ))}
          {generatedRecord && (
             <TabsContent value="generated_record" className="h-full m-0">
                <ScrollArea className="h-full pr-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>AI Generated Medical Record</CardTitle>
                            <CardDescription>This is a summary generated by AI based on the provided tab data.</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="prose prose-sm dark:prose-invert max-w-none p-4 bg-muted/50 rounded-lg">
                            <pre className="whitespace-pre-wrap font-sans text-sm">{generatedRecord.markdown}</pre>
                          </div>
                        </CardContent>
                    </Card>
                </ScrollArea>
             </TabsContent>
          )}
        </div>
      </Tabs>
      
      <footer className="mt-auto flex-shrink-0 bg-card p-4 border rounded-lg shadow-sm">
        <div className="flex flex-wrap items-center justify-center gap-4">
            <Button onClick={handleNewDocument} variant="outline"><FilePlus className="mr-2" /> New Document</Button>
            <Button onClick={handleGenerateRecord} disabled={isAiPending} variant="outline">
              {isAiPending ? <Loader2 className="animate-spin mr-2" /> : <Sparkles className="mr-2 text-accent" />}
              Generate Record
            </Button>
            <Button onClick={() => handleSave(false)} variant="outline"><Save className="mr-2"/>Save</Button>
            <Button onClick={() => handleSave(true)} variant="outline"><Lock className="mr-2"/>Save Encrypted</Button>
            <Button onClick={() => fileInputRef.current?.click()} variant="outline"><FileJson className="mr-2"/>Load</Button>
            <Button onClick={() => encryptedFileInputRef.current?.click()} variant="outline"><FileKey className="mr-2"/>Load Encrypted</Button>
            <Button onClick={handlePrintActiveTab} variant="outline"><Printer className="mr-2"/>Print Active Tab</Button>
            <Button onClick={handlePrintAll} variant="outline"><Printer className="mr-2"/>Print All</Button>
            <Input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Encryption Password" className="w-48"/>
            <input type="file" ref={fileInputRef} onChange={(e) => handleFileLoad(e, false)} accept=".json" className="hidden"/>
            <input type="file" ref={encryptedFileInputRef} onChange={(e) => handleFileLoad(e, true)} accept=".json" className="hidden"/>
        </div>
      </footer>
    </div>
  );
}
