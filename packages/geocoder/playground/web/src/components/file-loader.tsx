import { type ChangeEvent, useId } from 'react';

interface FileLoaderProps {
    label: string;
    onLoad: (text: string) => void;
}

const FileLoader = (props: FileLoaderProps) => {
    const { label, onLoad } = props;
    const inputId = useId();

    const loadFile = async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.item(0);
        if (!file) {
            return;
        }
        onLoad(await file.text());
    };

    return (
        <div className="flex flex-col gap-1">
            <label htmlFor={inputId}>{label}</label>
            <input
                id={inputId}
                type="file"
                className="file:mr-3 file:cursor-pointer file:rounded file:border file:border-gray-300 file:px-3 file:py-1 file:hover:bg-gray-100"
                onChange={(event) => {
                    void loadFile(event);
                }}
            />
        </div>
    );
};

export default FileLoader;
